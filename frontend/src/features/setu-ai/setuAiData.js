export const SETU_MODES = [
  {
    id: 'socratic',
    tag: 'Socratic',
    name: 'Socratic Mentor',
    desc: 'Guides with hints and questions without spoon-feeding',
  },
  {
    id: 'direct',
    tag: 'Direct',
    name: 'Technical Direct',
    desc: 'Concise explanations and production code snippets',
  },
  {
    id: 'placement',
    tag: 'Placement',
    name: 'Placement Strategist',
    desc: 'Interview prep, DSA patterns, and career advice',
  },
]

export const INITIAL_CONTEXT_SOURCES = [
  { id: 'langgraph', label: 'Skill Gap: LangGraph State Persistence', enabled: true },
  { id: 'sysdesign', label: 'Skill Gap: System Design & Scaling', enabled: true },
  { id: 'dp', label: 'Skill Gap: DSA Dynamic Programming', enabled: true },
]

export const STARTER_PROMPTS = [
  {
    id: 'langgraph',
    title: 'Debug LangGraph state updates',
    subtitle: 'Trace why node state overwrites instead of appending',
    prompt: 'Debug LangGraph state updates: why is my node state overwriting instead of appending?',
  },
  {
    id: 'dsa',
    title: 'Socratic DSA practice: Sliding Window',
    subtitle: 'Walk through an interview problem step by step',
    prompt: 'Socratic DSA practice: walk me through a Sliding Window interview problem step by step.',
  },
  {
    id: 'gaps',
    title: 'Analyze my placement skill gaps',
    subtitle: 'Prioritize what to prep before campus drives',
    prompt: 'Analyze my placement skill gaps and prioritize what to prep before campus drives.',
  },
  {
    id: 'sse',
    title: 'Explain FastAPI SSE streaming',
    subtitle: 'Compare SSE vs WebSockets for agent responses',
    prompt: 'Explain FastAPI SSE streaming and compare SSE vs WebSockets for agent responses.',
  },
]

export const INITIAL_THREADS = [
  {
    id: 't1',
    title: 'LangGraph cyclic state debugging',
    group: 'Today',
    messages: [
      {
        id: 'm101',
        role: 'user',
        content:
          'In my LangGraph agent, every time the tool node returns a response, it overwrites the previous messages in state instead of appending them. Why is this happening?',
      },
      {
        id: 'm102',
        role: 'ai',
        contextNote: 'Referenced Skill Gap: LangGraph State Persistence (Active Track: Agentic AI)',
        content: `Good catch. In LangGraph, when a node returns a dictionary update like \`{"messages": [new_msg]}\`, the default behavior for any \`TypedDict\` key is **complete replacement**, not list concatenation.

Before we jump straight to the fix, let us trace how LangGraph knows whether to overwrite or merge a field.`,
        checkpoint: {
          question:
            'In Python typing, which wrapper allows you to attach a reducer function (such as add_messages) directly to a TypedDict field?',
          hint: 'Think of the typing construct that pairs a type with metadata: Annotated[list, reducer_fn]. Without a reducer, LangGraph defaults to replacing the old list.',
          solution: `Attach \`add_messages\` via \`typing.Annotated\` so LangGraph merges new messages into the existing history:

\`\`\`python • graph.py
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    # Reducer appends incoming messages instead of overwriting
    messages: Annotated[list, add_messages]

def tool_node(state: AgentState):
    return {"messages": [("tool", "Search result payload")]}
\`\`\``,
          hintShown: false,
          solutionShown: false,
        },
      },
    ],
  },
  {
    id: 't2',
    title: 'Sliding Window vs Two Pointers drill',
    group: 'Today',
    messages: [
      {
        id: 'm201',
        role: 'user',
        content:
          'I often confuse when to use a variable-size Sliding Window versus standard Two Pointers in SDE-1 coding rounds.',
      },
      {
        id: 'm202',
        role: 'ai',
        contextNote: 'Referenced Focus: Campus Placement SDE-1 DSA Patterns',
        content: `Both techniques run in **O(n)** time, but they solve different structural constraints:

- **Sliding Window:** Use when you need a **contiguous subarray or substring** that satisfies a running condition (sum, distinct count, frequency map).
- **Two Pointers:** Use when you are comparing **pairs or endpoints** in a sorted array (or linked list) without needing every element in between to satisfy an aggregate invariant.

Try applying this distinction to a classic interview prompt below.`,
        checkpoint: {
          question:
            'Given an array of positive integers and a target K, you need the shortest contiguous subarray with sum >= K. Which invariant tells you when to shrink the left pointer?',
          hint: 'Since all numbers are positive, expanding right strictly increases the sum. Shrink left inside a while loop as long as current_sum >= K.',
          solution: `Use a variable-size **Sliding Window** and shrink while the window remains valid:

\`\`\`python • sliding_window.py
def min_subarray_len(target: int, nums: list[int]) -> int:
    left = 0
    curr_sum = 0
    best = float("inf")

    for right, val in enumerate(nums):
        curr_sum += val
        while curr_sum >= target:
            best = min(best, right - left + 1)
            curr_sum -= nums[left]
            left += 1

    return 0 if best == float("inf") else best
\`\`\``,
          hintShown: false,
          solutionShown: false,
        },
      },
    ],
  },
  {
    id: 't3',
    title: 'FastAPI SSE streaming with Postgres',
    group: 'Previous 7 Days',
    messages: [
      {
        id: 'm301',
        role: 'user',
        content:
          'Should I use Server-Sent Events (SSE) or WebSockets to stream LangGraph tokens from FastAPI to my React frontend?',
      },
      {
        id: 'm302',
        role: 'ai',
        contextNote: 'Referenced Track: Full Stack Developer + Agentic AI',
        content: `For LLM token streaming, **Server-Sent Events (SSE)** is almost always the cleaner production choice over WebSockets:

- **Unidirectional fit:** Chat prompts go up via standard HTTP \`POST\`, and tokens stream down over a single HTTP response.
- **Infrastructure simplicity:** Works seamlessly through load balancers, corporate proxies, and standard HTTP/2 without sticky WebSocket upgrade handling.
- **When to pick WebSockets:** Only if you need low-latency bidirectional audio or real-time collaborative cursors.

\`\`\`python • stream_api.py
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()

async def token_generator(prompt: str):
    async for chunk in agent_graph.astream({"messages": [("user", prompt)]}):
        yield f"data: {chunk}\\n\\n"
    yield "data: [DONE]\\n\\n"

@app.post("/chat/stream")
async def stream_chat(prompt: str):
    return StreamingResponse(token_generator(prompt), media_type="text/event-stream")
\`\`\``,
      },
    ],
  },
  {
    id: 't4',
    title: 'Campus placement SDE-1 roadmap',
    group: 'Previous 7 Days',
    messages: [
      {
        id: 'm401',
        role: 'user',
        content: 'With 6 weeks left for campus drives, how should I split my time across my DAKSH skill gaps?',
      },
      {
        id: 'm402',
        role: 'ai',
        contextNote: 'Referenced Skill Gaps: DSA DP, System Design, LangGraph Persistence',
        content: `Based on your active **DAKSH Skill Gap Analysis**, prioritize high-yield interview rounds in this order:

1. **Weeks 1-2 (DSA Core & DP):** Lock down Sliding Window, Trees/Graphs, and 1D/2D Dynamic Programming (knapsack, LCS, grid paths). Aim for 2 timed medium problems daily.
2. **Weeks 3-4 (Project Deep-Dive):** Harden your **Agentic AI + FastAPI** project with LangGraph checkpointing and clear latency/cost metrics so you can defend architecture decisions.
3. **Weeks 5-6 (Low-Level & System Design + Mocks):** Practice URL shortener, rate limiter, and notification service designs, plus 3 timed sessions in the **Interview Room**.`,
      },
    ],
  },
]

export function generateSimulatedReply(prompt, modeId, contextSources) {
  const p = prompt.toLowerCase()
  const activeContexts = contextSources
    .filter((c) => c.enabled)
    .map((c) => c.label.replace('Skill Gap: ', ''))
  const contextNote = activeContexts.length
    ? `Synced DAKSH Context: ${activeContexts.join(', ')}`
    : null
  const isSocratic = modeId === 'socratic'
  const isPlacement = modeId === 'placement'

  if (p.includes('langgraph') || p.includes('state')) {
    if (isSocratic) {
      return {
        contextNote,
        content: `When a LangGraph node returns a dictionary update, LangGraph replaces the existing key by default unless a **reducer function** is attached to that field in your \`State\` definition.

Let us verify how you are defining your state schema before modifying the node.`,
        checkpoint: {
          question:
            'How do you instruct LangGraph to append new messages to state["messages"] instead of overwriting the list?',
          hint: 'Use Annotated[list, add_messages] from typing and langgraph.graph.message.',
          solution: `Define your state with \`add_messages\` as the reducer:

\`\`\`python • state_graph.py
from typing import Annotated, TypedDict
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
\`\`\``,
          hintShown: false,
          solutionShown: false,
        },
      }
    }
    return {
      contextNote,
      content: `Use \`Annotated[list, add_messages]\` on your \`State\` schema so node updates append instead of overwriting.

\`\`\`python • state_graph.py
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    messages: Annotated[list, add_messages]

builder = StateGraph(AgentState)
builder.add_node("agent", call_model)
builder.add_edge(START, "agent")
builder.add_edge("agent", END)
graph = builder.compile()
\`\`\`

This preserves full turn-by-turn history across cyclic tool calls.`,
    }
  }

  if (p.includes('sliding window') || p.includes('dsa') || p.includes('dp')) {
    return {
      contextNote,
      content: `Let us break down the **Sliding Window** pattern cleanly:

- Expand the \`right\` pointer to include new elements until the window violates or satisfies the constraint.
- Shrink the \`left\` pointer while maintaining the running aggregate in **O(1)** per step.`,
      checkpoint: isSocratic
        ? {
            question:
              'In "Longest Substring Without Repeating Characters", what data structure gives O(1) lookup to detect duplicates as you advance the right pointer?',
            hint: 'A hash map storing each character to its most recent index lets you jump left directly past the duplicate.',
            solution: `Track the last seen index of each character in a dictionary:

\`\`\`python • longest_substring.py
def length_of_longest_substring(s: str) -> int:
    seen = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in seen and seen[ch] >= left:
            left = seen[ch] + 1
        seen[ch] = right
        best = max(best, right - left + 1)
    return best
\`\`\``,
            hintShown: false,
            solutionShown: false,
          }
        : null,
    }
  }

  if (p.includes('fastapi') || p.includes('sse') || p.includes('websocket')) {
    return {
      contextNote,
      content: `For streaming agent responses from **FastAPI**, **Server-Sent Events (SSE)** is preferred over WebSockets:

- **SSE:** Standard HTTP/1.1 or HTTP/2, automatic browser reconnection via \`EventSource\`, and trivial auth header support.
- **WebSockets:** Full-duplex TCP socket; ideal for live audio or multiplayer state, but adds unnecessary proxy complexity for text streaming.

\`\`\`python • sse_endpoint.py
from fastapi.responses import StreamingResponse

@app.post("/api/stream")
async def stream_agent(payload: dict):
    async def event_stream():
        async for token in run_agent_stream(payload["query"]):
            yield f"data: {token}\\n\\n"
    return StreamingResponse(event_stream(), media_type="text/event-stream")
\`\`\``,
    }
  }

  if (p.includes('skill gap') || p.includes('placement') || p.includes('campus') || isPlacement) {
    return {
      contextNote,
      content: `Based on your current **DAKSH Skill Gap Analysis**, here is the highest-leverage prep order for campus SDE-1 drives:

1. **DSA Dynamic Programming (High Priority):** Focus on 1D/2D DP transitions and memoization-to-tabulation conversions.
2. **LangGraph State Persistence (Project Defense):** Be ready to explain checkpointers, reducer functions, and latency trade-offs in your capstone.
3. **System Design Basics:** Review caching, rate limiting, and SSE vs WebSockets for real-time feeds.

Would you like to run a 10-minute mock technical drill on one of these areas?`,
    }
  }

  return {
    contextNote,
    content: `Here is a structured approach for **"${prompt}"**:

- **Clarify the constraint:** Identify the exact input/output contract and failure modes first.
- **Keep components modular:** Isolate state management, business logic, and transport layers cleanly.

Let me know if you want to inspect a specific code snippet or walk through a Socratic practice question.`,
  }
}
