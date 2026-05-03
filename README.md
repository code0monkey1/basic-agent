# Basic AI Agent — Built From Scratch

A fully functional AI agent implemented in ~100 lines of JavaScript — **no LangChain, no AutoGPT, no orchestration frameworks**. Just an LLM, a tool-calling loop, and plain Node.js.

Built to answer the question: *what is an AI agent, really?*

---

## The Core Idea

Every AI agent framework — LangChain, CrewAI, AutoGPT, LlamaIndex — is built on one primitive:

```
Agent = LLM + Tool Calls
```

The LLM doesn't execute code. It reads your tool descriptions and decides *which function to call and with what arguments*. Your code runs the function, sends the result back, and the LLM uses it to form a final answer.

That loop, written manually, is this entire project.

---

## How It Works

```
User input
    │
    ▼
LLM (Llama 3.3 via Groq)
    │
    ├── No tool needed ──► Direct reply to user
    │
    └── Tool needed ──► Returns { tool: "webSearch", args: { query: "..." } }
                              │
                              ▼
                        Your code runs the function
                              │
                              ▼
                        Result sent back to LLM
                              │
                              ▼
                        LLM forms final answer
```

The key insight: **the LLM never touches your functions directly**. It outputs a structured JSON decision. You dispatch, execute, and feed results back. This is identical to what `AgentExecutor` in LangChain does — just without the abstraction layer.

---

## Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `name` | Returns the user's name | none |
| `time` | Returns the current local time | none |
| `getAccountBalance` | Returns the current account balance | none |
| `updateAccountBalance` | Deposits or withdraws money | `amount: number` (positive = deposit, negative = withdrawal) |
| `webSearch` | Searches the web via Tavily API | `query: string` |

Each tool is a plain async function. The LLM picks which one to call based on the `description` field in the tool schema — nothing more.

---

## Tech Stack

| Technology | Role |
|------------|------|
| [Groq](https://groq.com) | LLM inference (Llama 3.3 70B) — chosen for its speed |
| [Tavily](https://tavily.com) | Real-time web search API |
| `readline/promises` | Built-in Node.js terminal I/O |
| `dotenv` | Environment variable management |

No vector databases. No agent frameworks. No unnecessary dependencies.

---

## Project Structure

```
basic-agent/
├── index.js        # Entire agent: tools, loop, LLM calls
├── .env            # API keys (not committed)
├── .gitignore
└── package.json
```

The entire agent logic lives in [index.js](index.js). Key sections:

- **Lines 8–35** — Tool functions (the actual implementations)
- **Lines 37–90** — Tool schemas (JSON descriptions the LLM reads)
- **Lines 99–107** — `complete()` — abstracted LLM call
- **Lines 109–137** — `chat()` — the agent loop
- **Lines 139–148** — Terminal REPL

---

## Getting Started

### Prerequisites

- Node.js v18+
- A [Groq API key](https://console.groq.com)
- A [Tavily API key](https://app.tavily.com)

### Installation

```bash
git clone https://github.com/code0monkey1/basic-agent.git
cd basic-agent
npm install
```

### Configuration

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
```

### Run

```bash
npm start
```

### Example Session

```
You: What is my name?
Agent: Your name is Chiranjeev.

You: What time is it?
Agent: It's 3:42:10 PM.

You: Deposit 500 into my account
Agent: Done! Your account balance is now 500.

You: What's the latest news about AI agents?
Agent: Here's what I found... [live web search results]

You: exit
Goodbye!
```

---

## Why This Matters

Most developers learning AI jump straight to LangChain or similar frameworks and treat them as black boxes. This project demonstrates that:

1. **Tool calling is just structured output** — the LLM returns JSON, your code acts on it
2. **The agent loop is ~20 lines** — nothing mystical happens inside `AgentExecutor`
3. **Descriptions are the interface** — the LLM's only contract with your tools is the `description` string
4. **Message history is the memory** — the growing `messages` array is all the agent "remembers"

Understanding this makes you a better engineer regardless of which framework you use. You debug faster, design better tools, and aren't surprised when things go wrong.

---

## What This Doesn't Cover (Yet)

- **Multi-step tool chaining** — calling multiple tools sequentially to solve one task
- **Parallel tool calls** — some models support calling multiple tools in one response
- **Persistent memory** — saving conversation history across sessions
- **Streaming** — printing the LLM response token-by-token as it arrives
- **Error handling** — retrying on tool failure, handling malformed tool arguments

These are natural next steps and what frameworks like LangChain add on top of this foundation.

---

## Extending It

Adding a new tool takes three steps:

**1. Write the function:**
```js
async function getCurrentWeather(city) {
  // call a weather API
  return `22°C, partly cloudy in ${city}`;
}
```

**2. Add the schema:**
```js
{
  type: "function",
  function: {
    name: "getCurrentWeather",
    description: "Returns current weather for a city. Use when the user asks about weather.",
    parameters: {
      type: "object",
      properties: {
        city: { type: "string", description: "The city name" }
      },
      required: ["city"]
    }
  }
}
```

**3. Add the dispatch:**
```js
else if (toolCall.function.name === "getCurrentWeather")
  result = await getCurrentWeather(args.city);
```

That's the entire extension surface.

---

## License

MIT
