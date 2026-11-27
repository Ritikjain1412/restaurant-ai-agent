# BistroAI — Autonomous Restaurant AI Agent

A full-stack agentic web application powered by *LangGraph, **FastAPI, **Groq LLM, and **React + Tailwind CSS*. BistroAI acts as an autonomous waiter that manages menu inquiries, real-time inventory updates, multi-step kitchen workflows, failure recovery, order cancellations, and automated GST billing.

## Live Demo

- *Frontend (Live App):* [Open BistroAI](https://restaurant-ai-agent-one.vercel.app)
- *Backend API (Render):* https://bistro-ai-backend-codb.onrender.com
- *API Docs (Swagger UI):* [Explore /docs](https://bistro-ai-backend-codb.onrender.com/docs)

> Note: The backend runs on Render's free tier, so the first request after inactivity may take ~30–40 seconds to wake up.

---

## Key Features

- *Autonomous Multi-Step Agent:* Orchestrates end-to-end restaurant workflows (take_order -> cook_food -> serve_food, cancellations, and billing) using LangGraph tool calling and stateful conversation memory (thread_id).
- *Conditional Failure Handling:* Gracefully handles out-of-stock requests as well as simulated cooking or serving failures without charging the customer.
- *Inspectable Agent Activity Trace:* Every AI response includes a collapsible *Kitchen & Agent Activity* panel displaying exact LangGraph tool calls, arguments, and tool outputs.
- *Real-Time Menu & Order Dashboard:* Live inventory counts update automatically after every order, paired with color-coded order status badges (Ordered, Cooked, Served, Cook Failed, Serve Failed, Cancelled).
- *Smart Billing & One-Click Reset:* Automatically calculates served item totals with 5% GST and includes a *New Table* reset to start a fresh session and restock inventory.
- *Responsive Dark UI:* Built for both desktop and mobile screens with a clean dark theme and quick-action prompt chips.

---

## Architecture & Workflow

text
User Prompt (React + Tailwind UI)
        │
        ▼
FastAPI Backend (/chat, /state, /reset)
        │
        ▼
LangGraph Stateful Agent (Groq LLM + Tool Nodes)
  ├── Check Menu & Live Stock
  ├── Place Order -> Cook Food -> Serve Food
  ├── Handle Out-of-Stock / Kitchen Failure Cases
  └── Cancel Order & Generate Final Bill (+5% GST)
        │
        ▼
JSON Response (AI Reply + Tool Trace + Updated Menu & Orders)


---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| *AI & Orchestration* | LangGraph, LangChain-Groq, Groq API |
| *Backend* | Python, FastAPI, Uvicorn, uv, python-dotenv |
| *Frontend* | React, Vite, Tailwind CSS, Lucide React |
| *Deployment* | Render (Backend API), Vercel (Frontend UI) |

---

## Project Structure

text
restaurant-ai-agent/
├── backend/
│   ├── agent.py            # LangGraph state, tools, and agent graph
│   ├── main.py             # FastAPI endpoints (/chat, /state, /reset)
│   └── requirements.txt    # Production Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # Main chat UI & Agent Activity trace
│   │   ├── Sidebar.jsx     # Live Menu, Stock & Orders tracker
│   │   └── index.css       # Tailwind CSS dark theme setup
│   └── package.json
└── .gitignore


---

## Run Locally

### 1. Backend Setup
bash
cd backend
uv sync

Create a .env file inside backend/ with your Groq API key:
env
GROQ_API_KEY=your_groq_api_key_here

Start the FastAPI server:
bash
uv run uvicorn main:app --reload


### 2. Frontend Setup
Open a second terminal from the project root:
bash
cd frontend
npm install
npm run dev

Open http://localhost:5173 in your browser.

---

## Author

*Ritik Jain*  
GitHub: [@Ritikjain1412](https://github.com/Ritikjain1412)
