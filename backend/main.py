import copy
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_core.messages import HumanMessage

import agent

# Original menu ki ek fresh copy save kar rahe hain (Reset button ke liye)
INITIAL_MENU = copy.deepcopy(agent.MENU)

# 1. FastAPI App banana
app = FastAPI(title="Restaurant AI Agent API")

# 2. CORS Middleware (React/Vercel frontend ko backend se baat karne ki permission)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Localhost aur Vercel dono se connect ho payega
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 3. Request Format define karna (Pydantic)
class ChatRequest(BaseModel):
    message: str
    thread_id: str = "table-1"


# Route 1: Health Check
@app.get("/")
def health_check():
    return {"status": "Restaurant AI Agent API is running!"}


# Route 2: Live Menu aur Orders bhejna
@app.get("/state")
def get_state():
    return {
        "menu": agent.MENU,
        "orders": agent.ORDERS,
    }


# Route 3: Main Chat Endpoint (LangGraph ko run karta hai)
@app.post("/chat")
def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    config = {"configurable": {"thread_id": req.thread_id}}
    steps = []
    final_reply = ""

    try:
        events = agent.app.stream(
            {"messages": [HumanMessage(content=req.message)]},
            config=config,
            stream_mode="updates",
        )

        for event in events:
            for node_name, node_output in event.items():
                if node_name == "agent":
                    msg = node_output["messages"][-1]
                    if msg.tool_calls:
                        for tc in msg.tool_calls:
                            steps.append({
                                "type": "tool_call",
                                "tool": tc["name"],
                                "args": tc.get("args", {}),
                            })
                    elif msg.content:
                        final_reply = msg.content

                elif node_name == "tools":
                    for tool_msg in node_output["messages"]:
                        steps.append({
                            "type": "tool_result",
                            "tool": tool_msg.name,
                            "content": tool_msg.content,
                        })

        return {
            "reply": final_reply,
            "steps": steps,
            "menu": agent.MENU,
            "orders": agent.ORDERS,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Route 4: Fresh Table / Demo Reset
@app.post("/reset")
def reset_restaurant():
    agent.MENU.clear()
    agent.MENU.update(copy.deepcopy(INITIAL_MENU))
    agent.ORDERS.clear()
    agent.order_counter = 1

    return {
        "status": "Restaurant reset successfully",
        "menu": agent.MENU,
        "orders": agent.ORDERS,
    }