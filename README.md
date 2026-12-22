![Deep Research Agent banner](docs/banner.png)

# Deep Research Agent 🚀

**An AI research agent built from scratch with LangGraph, LangChain, Gemini AI and JavaScript.**

Ask a question. The agent decides on its own when to **search the web**, when to **read a page**, and when it has enough information to write the answer.

No hard-coded steps. Just a state machine with a model, two tools and a loop.

![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1.x-1C3C3C?logo=langchain&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1.x-1C3C3C?logo=langchain&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-3.5%20Flash%20Lite-4285F4?logo=googlegemini&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-green)

---

## Table of Contents

- [What This Project Does](#what-this-project-does)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [How the Agent Works](#how-the-agent-works)
- [Architecture](#architecture)
- [Agent Workflow](#agent-workflow)
- [Request Lifecycle](#request-lifecycle)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Frontend](#frontend)
- [Getting Started](#getting-started)
- [Deploy to Vercel](#deploy-to-vercel)
- [Environment Variables](#environment-variables)
- [Example](#example)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [License](#license)

---

## What This Project Does

Most chatbots answer from what the model already knows. This project goes one step further.

It is a **tool-calling agent**:

1. It reads your question.
2. It decides if it needs fresh information from the web.
3. If yes, it calls a search tool. Then it can open the most useful pages.
4. It loops again: the model sees the tool results and decides what to do next.
5. When it has enough data, it stops calling tools and writes a clear research answer.

The agent loop is drawn as a graph. Nodes do work. Edges decide what runs next. The loop stops when the model returns no tool calls.

![Deep Research Agent illustration](docs/agent.png)

---

## Features

| Feature | Description |
| --- | --- |
| 🔎 **Web search tool** | `web_search` returns up to 10 results using the Ateve Search API. |
| 📄 **Page fetch tool** | `fetch_url` reads the text of any web page the agent chooses. |
| 🔁 **Agentic loop** | The model can call tools many times before it gives a final answer. |
| 🧠 **Gemini reasoning** | `gemini-3.5-flash-lite` plans the research and writes the result. |
| 🧩 **LangGraph state** | The conversation messages are the state, managed by `MessagesAnnotation`. |
| 💬 **Chat frontend** | A simple React chat UI with Tailwind CSS and Lucide icons. |
| ⚡ **Vite proxy** | The frontend sends `/api/chat` to the backend. No CORS setup needed. |
| ✅ **Input validation** | `/chat` returns `400` if `query` is missing or not a string. |

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Runtime | Node.js, ES Modules | Runs the backend |
| Agent framework | `@langchain/langgraph` | State graph, nodes, edges, `ToolNode` |
| LLM framework | `@langchain/core`, `@langchain/google-genai` | Messages, tools, Gemini client |
| Model | `gemini-3.5-flash-lite` | Reasoning and answer writing |
| Web tools | `ateve` | Web search and page fetch |
| API server | Express 5 | `GET /health`, `POST /chat` |
| Validation | Zod 4 | Tool input schemas |
| Frontend | React 19, Vite 7, Tailwind CSS 4 | Chat interface |
| Icons | `lucide-react` | UI icons |

---

## How the Agent Works

LangGraph uses four core ideas in this project.

### 1. State

The state is a list of messages. `MessagesAnnotation` defines it:

```js
const graph = new StateGraph(MessagesAnnotation)
```

Every node reads `state.messages` and returns new messages. LangGraph merges them into the state.

### 2. Nodes

A node is an async function. This project has two:

| Node | What it does |
| --- | --- |
| `llm` | Calls Gemini with the tools bound. Returns the AI message, which may include `tool_calls`. |
| `toolNode` | `ToolNode` runs the tools the model asked for and returns their results as tool messages. |

```js
const llmRes = async (state) => {
  const response = await llmwithTools.invoke(state.messages);
  return { messages: [response] };
};

const toolNode = new ToolNode(tools);
```

### 3. Edges

Edges connect the nodes:

```js
.addEdge(START, "llm")        // always start at the model
.addEdge("toolNode", "llm")   // after tools, go back to the model
```

### 4. Conditional edges

The important part is the decision after the model runs:

```js
const shouldContinue = async (state) => {
  const lastMessage = state.messages[state.messages.length - 1];
  if (!lastMessage.tool_calls?.length) {
    return END; // No tool calls: end the graph
  }
  return "toolNode"; // Tool calls: run the tools
};
```

```js
.addConditionalEdges("llm", shouldContinue)
```

So the model controls the flow:

- **Tool calls in the answer** → go to `toolNode`.
- **No tool calls** → the answer is ready → `END`.

This is what makes the agent *agentic*. The developer does not decide how many searches happen. The model does.

### The Tools

Both tools use the `tool()` helper from `@langchain/core/tools` and a Zod schema.

**`web_search`** — search the web for a query.

```js
const websearchTool = tool(
  async ({ query }) => {
    const response = await ateve.search({
      query,
      maxResults: 10,
      safeSearch: true,
    });
    return JSON.stringify(response);
  },
  {
    name: "web_search",
    description: "Search the web for information. Input is a search query.",
    schema: z.object({ query: z.string().describe("web search query") }),
  }
);
```

**`fetch_url`** — read the content of a web page.

```js
const fetchTool = tool(
  async ({ url }) => {
    const response = await ateve.fetch(url);
    return JSON.stringify(response);
  },
  {
    name: "fetch_url",
    description: "Fetch the content of a web page. Input is a URL.",
    schema: z.object({ url: z.string().describe("web page URL") }),
  }
);
```

Tools return `JSON.stringify(response)` so the model gets clean text it can read.

---

## Architecture

```mermaid
flowchart LR
    U["User"] --> UI["React Chat UI<br/>React 19 + Tailwind 4 + Lucide"]
    UI -->|"POST /api/chat<br/>{ query }"| PX["Vite dev proxy<br/>:5173 /api to :5000"]
    PX --> API["Express API<br/>backend/index.js"]

    subgraph AGENT["LangGraph Agent - backend/graph.js"]
        direction TB
        LLM["llm node<br/>Gemini + bound tools"]
        TN["toolNode<br/>ToolNode"]
        LLM -->|"tool_calls"| TN
        TN -->|"tool results"| LLM
        LLM -->|"final answer"| DONE["END"]
    end

    API -->|"graph.invoke(messages)"| AGENT
    AGENT -->|"{ reply }"| API
    API -->|"JSON response"| UI
    UI --> U

    TN -->|"web_search"| ATEVE["Ateve API<br/>Search"]
    TN -->|"fetch_url"| ATEVE2["Ateve API<br/>Fetch URL"]
    LLM <--> GEM["Google Gemini<br/>gemini-3.5-flash-lite"]
```

The backend and frontend are two separate apps:

- **`backend/`** — Express server on port `5000`. Owns the agent.
- **`frontend/`** — Vite dev server on port `5173`. Serves the UI and proxies `/api/*` to the backend.

---

## Agent Workflow

```mermaid
flowchart TD
    A(["START"]) --> B["llm node<br/>Send messages to Gemini"]
    B --> C{"Does the last message<br/>have tool_calls?"}
    C -- "Yes" --> D["toolNode<br/>Run web_search / fetch_url"]
    D -->|"Append tool results"| B
    C -- "No" --> E(["END"])
    E --> F["Express reads last message<br/>and returns reply"]
```

### Step-by-step: "What happened in AI this week?"

| Step | Node | What happens |
| --- | --- | --- |
| 1 | `START` → `llm` | The user question goes to Gemini with the tool schemas. |
| 2 | `llm` | Gemini calls `web_search` with a query like `"AI news this week"`. |
| 3 | `shouldContinue` | Sees `tool_calls` → routes to `toolNode`. |
| 4 | `toolNode` | Runs the search, returns 10 results as a tool message. |
| 5 | `llm` | Gemini reads the results. It calls `fetch_url` on 2–3 useful links. |
| 6 | `toolNode` | Fetches and returns the page content. |
| 7 | `llm` | Gemini now has enough data. It writes a summary with no tool calls. |
| 8 | `shouldContinue` | No tool calls → `END`. |
| 9 | `/chat` | Sends `{ reply: "..." }` to the frontend. |

---

## Request Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant API as Express /chat
    participant Agent as LangGraph
    participant Gemini as Gemini API
    participant Tools as Ateve Tools

    User->>UI: Type a question and press Enter
    UI->>API: POST /api/chat { query }
    API->>Agent: graph.invoke(messages)
    Agent->>Gemini: System + Human messages + tool schemas

    loop Agent loop, until no tool_calls
        Gemini-->>Agent: tool_calls or final answer
        alt tool_calls present
            Agent->>Tools: web_search / fetch_url
            Tools-->>Agent: JSON results
            Agent->>Gemini: messages + tool results
        else final answer
            Agent-->>API: messages with final AI message
        end
    end

    API-->>UI: { reply }
    UI-->>User: Show answer bubble
```

---

## Project Structure

```text
deep-research-agent/
├── api/
│   ├── chat.js                 # Vercel function: POST /api/chat
│   └── health.js               # Vercel function: GET /api/health
├── backend/
│   ├── config/
│   │   ├── ateve.js            # Ateve client (search + fetch)
│   │   └── llm.js              # Gemini chat model
│   ├── tools/
│   │   ├── websearchTool.js    # web_search tool
│   │   └── fetchTool.js        # fetch_url tool
│   ├── chat.js                 # runAgent(): runs the graph, returns reply text
│   ├── graph.js                # LangGraph state graph
│   ├── index.js                # Express server and /chat route
│   ├── package.json
│   └── .env                    # Secrets, not committed
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # Chat UI
│   │   ├── index.css           # Tailwind import + base styles
│   │   └── main.jsx            # React entry
│   ├── index.html
│   ├── vite.config.js          # Dev proxy to backend
│   └── package.json
├── docs/
│   ├── banner.png              # README banner
│   └── agent.png               # README illustration
├── api/                        # Serverless entry points for Vercel
├── vercel.json                 # Vercel build and output settings
├── .gitignore
└── README.md
```

| File | Role |
| --- | --- |
| `backend/index.js` | Starts Express, validates `query`, runs the agent, sends the reply. |
| `backend/chat.js` | `runAgent(query)`: runs the graph and extracts the reply text. Used by Express and Vercel. |
| `api/chat.js` | Vercel serverless function for `POST /api/chat`. |
| `api/health.js` | Vercel serverless function for `GET /api/health`. |
| `backend/graph.js` | Builds the agent: nodes, edges, conditional edge, compiled graph. |
| `backend/config/llm.js` | Creates `ChatGoogleGenerativeAI` with `gemini-3.5-flash-lite`. |
| `backend/config/ateve.js` | Creates the Ateve client from `ATEVE_API_KEY`. |
| `backend/tools/websearchTool.js` | `web_search` tool. |
| `backend/tools/fetchTool.js` | `fetch_url` tool. |
| `frontend/src/App.jsx` | Messages, input, loading state, error box, suggestion chips. |
| `frontend/vite.config.js` | Proxies `/api` to `http://127.0.0.1:5000`. |

---

## API Reference

Base URL: `http://localhost:5000`

### `GET /health`

Check that the server is running.

**Response `200`**

```json
{ "message": "Healthy" }
```

### `POST /chat`

Run the agent on one question.

**Request body**

```json
{ "query": "What are the latest AI model releases?" }
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `query` | string | Yes | Must be a non-empty string. |

**Response `200`**

```json
{ "reply": "Here is a summary of the latest AI model releases..." }
```

**Response `400`** — missing or invalid `query`

```json
{ "error": "Please provide a valid \"query\" string." }
```

**Response `500`** — agent or API failure

```json
{ "error": "Error message" }
```

> **Note:** The agent can take 10–60 seconds. It may run several searches and page fetches before it answers.

---

## Frontend

The frontend is a single-page chat app.

```mermaid
flowchart TB
    H["Header<br/>Title + New chat button"] --> M["Messages area<br/>User bubbles, assistant bubbles, loading, errors"]
    M --> F["Input bar<br/>Text field + Send button"]
    F -->|"Enter or Send"| S["sendMessage()"]
    S -->|"POST /api/chat"| B["Backend"]
    B -->|"{ reply }"| M
```

| Part | Behavior |
| --- | --- |
| Empty state | Shows a bot icon, a short intro and 3 suggestion buttons. |
| Sending | Enter or the Send button sends the question. Input is disabled while waiting. |
| Loading | Shows a spinner with "Researching...". |
| Errors | Shows a red box with the error message. |
| New chat | Clears messages and errors. |
| Auto-scroll | Scrolls to the newest message. |

---

## Getting Started

### Prerequisites

- **Node.js 20+** (tested on Node 24)
- **Google AI Studio API key** for Gemini
- **Ateve API key** for web search and fetch

### 1. Clone the repo

```bash
git clone https://github.com/RishabhMalviya75/deep-research-agent.git
cd deep-research-agent
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
GOOGLE_API_KEY=your_google_api_key
ATEVE_API_KEY=your_ateve_api_key
```

Start the backend:

```bash
npm run dev
```

Check it:

```bash
curl http://localhost:5000/health
```

### 3. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:5173** in your browser.

The frontend sends requests to `/api/chat`. Vite forwards them to `http://127.0.0.1:5000/chat`.

### 4. Try it

Ask: *"What are the latest AI model releases?"*

The agent searches the web, reads pages, and writes the answer.

---

## Deploy to Vercel

Vercel hosts both parts of this project in one deployment:

- **Frontend** — the React app is built and served as static files at `/`.
- **Backend** — `api/chat.js` and `api/health.js` run as Node serverless functions at `/api/chat` and `/api/health`.

The frontend already calls `/api/chat`. On Vercel, the frontend and the API share the same domain, so no proxy or CORS setup is needed.

```mermaid
flowchart LR
    U["Browser"] --> S["Vercel Static Hosting<br/>frontend/dist"]
    U -->|"POST /api/chat"| F["Serverless Function<br/>api/chat.js"]
    U -->|"GET /api/health"| H["Serverless Function<br/>api/health.js"]
    F --> A["LangGraph Agent<br/>backend/graph.js"]
    A --> G["Gemini + Ateve"]
```

### Settings in `vercel.json`

| Setting | Value | Purpose |
| --- | --- | --- |
| `framework` | `vite` | Uses the Vite preset. |
| `installCommand` | `npm install && npm --prefix frontend install` | Installs root and frontend packages. |
| `buildCommand` | `npm --prefix frontend run build` | Builds the React app. |
| `outputDirectory` | `frontend/dist` | Serves the built frontend. |

Vercel finds `api/*.js` automatically. The agent can take up to about 60 seconds, and the default Node function limit is 300 seconds, so no timeout setting is needed.

### Steps

1. Push this repo to GitHub.
2. Open [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the root directory as the repo root. Do not set `frontend` as the root. The values in `vercel.json` are used.
4. Add the environment variables before you deploy:

   | Name | Value |
   | --- | --- |
   | `GOOGLE_API_KEY` | Your Google AI Studio key |
   | `ATEVE_API_KEY` | Your Ateve key |

5. Click **Deploy**.
6. Open the deployment URL and ask a question.
7. Check the API at `https://your-project.vercel.app/api/health`. It returns `{"message":"Healthy"}`.

Do not upload `backend/.env`. Set the keys in the Vercel project settings instead.

### Vercel troubleshooting

| Problem | Cause | Fix |
| --- | --- | --- |
| `404` on `/api/chat` | The `api/` folder or `vercel.json` is missing from the deployment. | Push all files and redeploy. |
| `500` with an auth error | Env vars are missing. | Add them in **Settings → Environment Variables**, then redeploy. |
| `504` timeout | The agent ran too long. | Try again or ask a narrower question. |
| Frontend loads but chat fails | The backend functions failed to build. | Check the function logs in the Vercel dashboard. |

---

## Environment Variables

These live in `backend/.env`. The file is gitignored — never commit it.

| Variable | Required | Description |
| --- | --- | --- |
| `GOOGLE_API_KEY` | Yes | Google AI Studio key for Gemini. |
| `ATEVE_API_KEY` | Yes | Ateve key for web search and page fetch. |
| `PORT` | No | Backend port. Default is `5000`. |

---

## Example

**Request**

```bash
curl -X POST http://localhost:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"query":"Summarize the top technology news today."}'
```

**Response (shortened)**

```json
{
  "reply": "Here are today's top technology stories:\n\n1. ...\n2. ...\n3. ..."
}
```

---

## Troubleshooting

| Problem | Cause | Fix |
| --- | --- | --- |
| `400 Please provide a valid "query" string.` | The body has no `query` string. | Send `{ "query": "..." }` with `Content-Type: application/json`. |
| `500` with an auth error | Missing or wrong API key. | Check `backend/.env` and restart the backend. |
| `ECONNREFUSED` in the frontend | The backend is not running. | Start it with `cd backend && npm run dev`. |
| Frontend shows "Request failed (500)" | The agent or a tool failed. | Read the backend terminal for the `Chat error:` log. |
| Agent answers slowly | It is running several searches and fetches. | Wait, or ask a narrower question. |
| Port 5000 is already in use | Another process owns the port. | Set a new `PORT` in `.env` and update `frontend/vite.config.js`. |

---

## Roadmap

- [ ] Stream the agent steps to the UI so you can watch each search and fetch.
- [ ] Add a dedicated report node that writes long, structured reports.
- [ ] Save chat history across sessions.
- [ ] Add a source list with links in the answer.
- [ ] Add a loop limit to protect against endless tool calls.

---

## License

ISC
