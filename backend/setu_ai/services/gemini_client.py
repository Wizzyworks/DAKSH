"""
Google Gemini API client for SETU AI Mentor.
Reads GEMINI_API_KEY and GEMINI_MODEL from Django settings / environment.
Gracefully falls back to deterministic local responses if GEMINI_API_KEY is empty
or google-genai is not installed yet.
"""

import json
import logging
import os
import re
from typing import Any, Dict, List, Optional

from django.conf import settings

logger = logging.getLogger(__name__)

try:
    from google import genai
    from google.genai import types
    GENAI_AVAILABLE = True
except ImportError:
    genai = None
    types = None
    GENAI_AVAILABLE = False


def _build_system_instruction(mode: str, context_sources: List[str]) -> str:
    context_str = ', '.join(context_sources) if context_sources else 'General Placement & Engineering Prep'

    if mode == 'socratic':
        return (
            "You are SETU AI, a Socratic placement and engineering mentor for the DAKSH platform. "
            f"Active candidate context: {context_str}. "
            "Guide the student clearly without immediately spoon-feeding the final answer. "
            "Return ONLY valid JSON with keys:\n"
            '- "content": concise markdown explanation (use ### headings, bullets, and ```lang fenced code blocks when needed).\n'
            '- "checkpoint": either null OR an object {"question": str, "hint": str, "solution": str (markdown with code example if relevant)}.'
        )
    if mode == 'placement':
        return (
            "You are SETU AI, a Campus Placement Strategist for the DAKSH platform. "
            f"Active candidate context: {context_str}. "
            "Provide actionable, prioritized interview prep advice, DSA patterns, and project defense tips in crisp markdown."
        )
    return (
        "You are SETU AI, a Technical Direct engineering mentor for the DAKSH platform. "
        f"Active candidate context: {context_str}. "
        "Provide concise, accurate explanations and production-ready code snippets in markdown."
    )


def _fallback_reply(prompt: str, mode: str, context_note: Optional[str]) -> Dict[str, Any]:
    p = prompt.lower()
    if 'langgraph' in p or 'state' in p:
        if mode == 'socratic':
            return {
                'context_note': context_note or '',
                'content': (
                    'When a LangGraph node returns a dictionary update, LangGraph replaces the existing key '
                    'by default unless a **reducer function** is attached to that field in your `State` schema.\n\n'
                    'Let us verify how your state schema merges incoming messages.'
                ),
                'checkpoint': {
                    'question': 'Which Python typing wrapper attaches a reducer (like add_messages) to a TypedDict field?',
                    'hint': 'Use Annotated[list, reducer_fn] from typing so LangGraph appends instead of overwriting.',
                    'solution': (
                        'Attach `add_messages` via `typing.Annotated`:\n\n'
                        '```python\n'
                        'from typing import Annotated, TypedDict\n'
                        'from langgraph.graph.message import add_messages\n\n'
                        'class AgentState(TypedDict):\n'
                        '    messages: Annotated[list, add_messages]\n'
                        '```'
                    ),
                },
                'used_gemini': False,
            }
        return {
            'context_note': context_note or '',
            'content': (
                'Use `Annotated[list, add_messages]` on your `TypedDict` state schema so LangGraph appends messages:\n\n'
                '```python\n'
                'from typing import Annotated, TypedDict\n'
                'from langgraph.graph.message import add_messages\n\n'
                'class AgentState(TypedDict):\n'
                '    messages: Annotated[list, add_messages]\n'
                '```'
            ),
            'checkpoint': None,
            'used_gemini': False,
        }

    return {
        'context_note': context_note or '',
        'content': (
            f'Here is a structured breakdown for **"{prompt}"**:\n\n'
            '- **Clarify the contract:** Identify exact inputs, outputs, and edge cases first.\n'
            '- **Keep components modular:** Separate state updates, business logic, and API transport.\n\n'
            '*(Add `GEMINI_API_KEY` in `backend/.env` to enable live Google Gemini responses.)*'
        ),
        'checkpoint': None,
        'used_gemini': False,
    }


def _extract_json_payload(raw_text: str) -> Optional[Dict[str, Any]]:
    cleaned = raw_text.strip()
    if cleaned.startswith('```'):
        cleaned = re.sub(r'^```(?:json)?\s*', '', cleaned)
        cleaned = re.sub(r'\s*```$', '', cleaned)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict) and 'content' in parsed:
            return parsed
    except Exception:
        pass
    return None


def generate_setu_reply(
    prompt: str,
    mode: str = 'socratic',
    context_sources: Optional[List[str]] = None,
    history: Optional[List[Dict[str, str]]] = None,
    attachment_name: str = '',
) -> Dict[str, Any]:
    """
    Generates a SETU AI reply via Google Gemini API when GEMINI_API_KEY is configured,
    falling back safely when the key is blank or google-genai is unavailable.
    """
    sources = context_sources or []
    context_note = f"Synced DAKSH Context: {', '.join(sources)}" if sources else ''

    api_key = (
        getattr(settings, 'GEMINI_API_KEY', '') or
        os.getenv('GEMINI_API_KEY', '')
    ).strip()

    model_name = (
        getattr(settings, 'GEMINI_MODEL', '') or
        os.getenv('GEMINI_MODEL', '') or
        'gemini-3.5-flash-lite'
    ).strip()

    if not api_key or not GENAI_AVAILABLE:
        if not api_key:
            logger.info('[SETU-AI] GEMINI_API_KEY is empty. Using local fallback response.')
        else:
            logger.warning('[SETU-AI] google-genai package not installed. Using local fallback response.')
        return _fallback_reply(prompt, mode, context_note)

    try:
        client = genai.Client(api_key=api_key)
        system_instruction = _build_system_instruction(mode, sources)

        contents = []
        for item in (history or [])[-10:]:
            role = 'model' if item.get('role') == 'ai' else 'user'
            text = item.get('content', '').strip()
            if text:
                contents.append(types.Content(role=role, parts=[types.Part.from_text(text=text)]))

        user_text = prompt if not attachment_name else f"[Attached file: {attachment_name}]\n{prompt}"
        contents.append(types.Content(role='user', parts=[types.Part.from_text(text=user_text)]))

        config_kwargs: Dict[str, Any] = {
            'system_instruction': system_instruction,
            'temperature': 0.4,
        }
        if mode == 'socratic':
            config_kwargs['response_mime_type'] = 'application/json'

        candidate_models = []
        for m in [model_name, 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite']:
            if m and m not in candidate_models:
                candidate_models.append(m)

        response = None
        last_err = None
        for m in candidate_models:
            try:
                response = client.models.generate_content(
                    model=m,
                    contents=contents,
                    config=types.GenerateContentConfig(**config_kwargs),
                )
                break
            except Exception as model_exc:
                last_err = model_exc
                logger.warning(f'[SETU-AI] Model {m} failed ({model_exc}), trying next fallback model...')

        if response is None:
            raise last_err or RuntimeError('All Gemini models failed')

        raw_text = (getattr(response, 'text', '') or '').strip()
        if not raw_text:
            return _fallback_reply(prompt, mode, context_note)

        if mode == 'socratic':
            parsed = _extract_json_payload(raw_text)
            if parsed:
                cp = parsed.get('checkpoint')
                if isinstance(cp, dict) and cp.get('question'):
                    cp.setdefault('hint', '')
                    cp.setdefault('solution', '')
                    cp['hintShown'] = False
                    cp['solutionShown'] = False
                else:
                    cp = None
                return {
                    'context_note': context_note,
                    'content': str(parsed.get('content', raw_text)),
                    'checkpoint': cp,
                    'used_gemini': True,
                }

        return {
            'context_note': context_note,
            'content': raw_text,
            'checkpoint': None,
            'used_gemini': True,
        }
    except Exception as exc:
        logger.error(f'[SETU-AI] Gemini API call failed: {exc}')
        return _fallback_reply(prompt, mode, context_note)
