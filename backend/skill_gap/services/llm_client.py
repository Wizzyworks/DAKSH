"""
Unified LLM Client Service for DAKSH.
Dynamically resolves provider, base_url, and model based on the API key prefix in .env:
1. xAI (Grok): Keys starting with 'xai-' -> base_url='https://api.x.ai/v1', model='grok-2-latest'
2. Groq: Keys starting with 'gsk_' -> base_url='https://api.groq.com/openai/v1', model='llama-3.3-70b-versatile'
3. OpenAI: Keys starting with 'sk-' -> base_url='https://api.openai.com/v1', model='gpt-4o-mini'
"""

import os
import re
import json
import logging
from types import SimpleNamespace
from typing import Tuple, Optional, Any
import httpx
from django.conf import settings
from groq import Groq

logger = logging.getLogger(__name__)


class HTTPChatCompletions:
    """
    Direct HTTP client for OpenAI-compatible REST endpoints (such as xAI Grok and OpenAI)
    that avoids Groq SDK's hardcoded '/openai/v1' path issue.
    """
    def __init__(self, api_key: str, base_url: str):
        self.api_key = api_key
        self.base_url = base_url.rstrip('/')

    def create(self, model: str, messages: list, temperature: float = 0.2, response_format: dict = None, **kwargs):
        # Official endpoint: {base_url}/chat/completions (e.g. https://api.x.ai/v1/chat/completions)
        endpoint = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
        }
        if response_format:
            payload["response_format"] = response_format

        with httpx.Client(timeout=45.0) as http_client:
            resp = http_client.post(endpoint, headers=headers, json=payload)
            if resp.status_code == 404 and not self.base_url.endswith('/v1'):
                # Try with /v1
                alt_endpoint = f"{self.base_url}/v1/chat/completions"
                resp = http_client.post(alt_endpoint, headers=headers, json=payload)

            if resp.status_code != 200:
                try:
                    err_json = resp.json()
                    err_msg = err_json.get('error', {}).get('message', resp.text)
                except Exception:
                    err_msg = resp.text
                raise RuntimeError(f"HTTP {resp.status_code} from {endpoint}: {err_msg}")

            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=content))])


class HTTPLLMClient:
    def __init__(self, api_key: str, base_url: str):
        self.chat = SimpleNamespace(completions=HTTPChatCompletions(api_key, base_url))


def get_llm_client_and_model() -> Tuple[Optional[Any], Optional[str]]:
    """
    Returns (client, model_name) configured for the detected LLM provider.
    """
    api_key = (
        getattr(settings, 'GROQ_API_KEY', '') or
        os.getenv('GROQ_API_KEY', '') or
        getattr(settings, 'XAI_API_KEY', '') or
        os.getenv('XAI_API_KEY', '') or
        getattr(settings, 'OPENAI_API_KEY', '') or
        os.getenv('OPENAI_API_KEY', '')
    ).strip()

    configured_model = (
        getattr(settings, 'GROQ_MODEL', '') or
        os.getenv('GROQ_MODEL', '')
    ).strip()

    custom_base_url = (
        getattr(settings, 'LLM_BASE_URL', '') or
        os.getenv('LLM_BASE_URL', '')
    ).strip()

    if not api_key:
        logger.warning("[DAKSH-LLM] No LLM API key detected in settings or environment. AI features will use smart dynamic fallback pool.")
        return None, None

    # 1. Keys starting with 'gsk_' -> Use native Groq SDK
    if api_key.startswith('gsk_'):
        base_url = 'https://api.groq.com/openai/v1'
        model = configured_model or 'llama-3.3-70b-versatile'
        logger.info(f"[DAKSH-LLM] Auto-detected Groq key. Using Groq SDK with model '{model}'")
        try:
            client = Groq(api_key=api_key)
            return client, model
        except Exception as e:
            logger.error(f"[DAKSH-LLM] Failed to initialize Groq client: {e}")
            return None, None

    # 2. Keys starting with 'xai-' -> Use HTTP client with https://api.x.ai/v1
    if api_key.startswith('xai-'):
        base_url = (custom_base_url if (custom_base_url and custom_base_url.startswith(('http://', 'https://'))) else "https://api.x.ai/v1")
        if not configured_model or 'llama' in configured_model.lower():
            model = 'grok-2-latest'
        else:
            model = configured_model
        logger.info(f"[DAKSH-LLM] Auto-detected xAI (Grok) key. Using endpoint {base_url} with model '{model}'")
        return HTTPLLMClient(api_key=api_key, base_url=base_url), model

    # 3. Keys starting with 'sk-' -> Use HTTP client with OpenAI
    if api_key.startswith('sk-'):
        base_url = (custom_base_url if (custom_base_url and custom_base_url.startswith(('http://', 'https://'))) else "https://api.openai.com/v1")
        model = configured_model or 'gpt-4o-mini'
        logger.info(f"[DAKSH-LLM] Auto-detected OpenAI key. Using endpoint {base_url} with model '{model}'")
        return HTTPLLMClient(api_key=api_key, base_url=base_url), model

    # 4. Custom base_url or default
    if custom_base_url and custom_base_url.startswith(('http://', 'https://')):
        base_url = custom_base_url
        model = configured_model or 'llama-3.3-70b-versatile'
        return HTTPLLMClient(api_key=api_key, base_url=base_url), model

    # Fallback to Groq SDK
    base_url = 'https://api.groq.com/openai/v1'
    model = configured_model or 'llama-3.3-70b-versatile'
    try:
        client = Groq(api_key=api_key)
        return client, model
    except Exception as e:
        logger.error(f"[DAKSH-LLM] Failed to initialize Groq client: {e}")
        return None, None


def call_chat_completion(client: Any, model: str, system_prompt: str, user_prompt: str, temperature: float = 0.2) -> str:
    """
    Executes a chat completion call with automatic fallback if json_object format is unsupported.
    """
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt}
    ]

    try:
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            response_format={"type": "json_object"}
        )
        return response.choices[0].message.content
    except Exception as e:
        logger.warning(f"[DAKSH-LLM] json_object call failed ({e}). Retrying without response_format...")
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
        )
        return response.choices[0].message.content


def parse_json_safely(raw_text: str) -> Any:
    """
    Cleans markdown code fences and parses JSON payload reliably.
    """
    cleaned = re.sub(r'^```(?:json)?\s*', '', raw_text.strip(), flags=re.MULTILINE)
    cleaned = re.sub(r'\s*```$', '', cleaned.strip(), flags=re.MULTILINE)
    return json.loads(cleaned)
