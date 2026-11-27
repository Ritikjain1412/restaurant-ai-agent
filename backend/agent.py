import random
from typing import Annotated, TypedDict
import os
from dotenv import load_dotenv
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

# .env file se GROQ_API_KEY load karne ke liye
load_dotenv()
my_api_key=os.getenv("GROQ_API_KEY")
model="openai/gpt-oss-120b"
llm=ChatGroq(api_key=my_api_key,model=model,temperature=0)

# Register 1: Restaurant ka Full Live Menu
MENU = {
    # --- Starters ---
    "paneer tikka": {"category": "Starters", "price": 220, "qty": 6},
    "veg manchurian": {"category": "Starters", "price": 180, "qty": 8},
    "crispy corn": {"category": "Starters", "price": 160, "qty": 5},
    "spring roll": {"category": "Starters", "price": 140, "qty": 10},

    # --- Main Course ---
    "paneer butter masala": {"category": "Main Course", "price": 280, "qty": 5},
    "dal makhani": {"category": "Main Course", "price": 230, "qty": 7},
    "kadhai paneer": {"category": "Main Course", "price": 270, "qty": 4},
    "chole bhature": {"category": "Main Course", "price": 160, "qty": 6},
    "masala dosa": {"category": "Main Course", "price": 150, "qty": 6},

    # --- Breads & Rice ---
    "butter naan": {"category": "Breads & Rice", "price": 50, "qty": 20},
    "garlic naan": {"category": "Breads & Rice", "price": 65, "qty": 15},
    "tandoori roti": {"category": "Breads & Rice", "price": 30, "qty": 25},
    "veg biryani": {"category": "Breads & Rice", "price": 240, "qty": 4},
    "jeera rice": {"category": "Breads & Rice", "price": 140, "qty": 10},

    # --- Beverages ---
    "cold coffee": {"category": "Beverages", "price": 120, "qty": 8},
    "masala chai": {"category": "Beverages", "price": 40, "qty": 20},
    "fresh lime soda": {"category": "Beverages", "price": 80, "qty": 12},

    # --- Desserts ---
    "gulab jamun": {"category": "Desserts", "price": 90, "qty": 10},
    "brownie with ice cream": {"category": "Desserts", "price": 180, "qty": 0},
}

# Register 2: Active Orders track karne ke liye
ORDERS = {}
order_counter = 1

@tool
def get_menu() -> str:
    """Returns the restaurant's live menu with categories, prices (in INR), and available quantities."""
    categories = {}

    for dish, info in MENU.items():
        cat = info["category"]
        if cat not in categories:
            categories[cat] = []

        if info["qty"] > 0:
            stock_status = f"Available: {info['qty']}"
        else:
            stock_status = "Out of Stock"

        categories[cat].append(f"  - {dish.title()} | ₹{info['price']} | {stock_status}")

    lines = ["--- Today's Menu ---"]
    for cat, items in categories.items():
        lines.append(f"\n[{cat}]")
        lines.extend(items)

    return "\n".join(lines)


@tool
def take_order(dish_name: str, quantity: int) -> str:
    """
    Takes a customer's order for a dish and quantity.
    Checks whether the dish exists on the menu and if enough stock is available.
    """
    global order_counter
    dish = dish_name.strip().lower()

    if dish not in MENU:
        return "Not available, please try another dish."

    if quantity <= 0:
        return "Invalid quantity. Please order at least 1 unit."

    available_qty = MENU[dish]["qty"]

    if available_qty == 0:
        return f"Sorry, {dish.title()} is currently out of stock. Please try another dish."

    if quantity > available_qty:
        return (
            f"Sorry, only {available_qty} unit(s) of {dish.title()} are available right now. "
            f"Would you like to order {available_qty} instead or try another dish?"
        )

    price = MENU[dish]["price"]
    total_price = price * quantity
    MENU[dish]["qty"] -= quantity

    order_id = f"ORD-{order_counter}"
    order_counter += 1

    ORDERS[order_id] = {
        "dish": dish,
        "quantity": quantity,
        "unit_price": price,
        "total_price": total_price,
        "status": "ordered",
    }

    return (
        f"Order confirmed! Order ID: {order_id} | "
        f"{quantity}x {dish.title()} (₹{price} each) | Total: ₹{total_price}. "
        f"You can now send Order {order_id} to the kitchen using cook_food."
    )


@tool
def cook_food(order_id: str) -> str:
    """
    Cooks a confirmed order in the kitchen.
    Simulates occasional realistic kitchen failures (such as a burnt dish or missing ingredient).
    """
    oid = order_id.strip().upper()

    if oid not in ORDERS:
        return f"Order ID '{oid}' not found. Please verify the Order ID."

    order = ORDERS[oid]
    dish = order["dish"].title()
    status = order["status"]

    if status == "cooked":
        return f"Order {oid} ({dish}) is already cooked and ready to be served."
    if status == "served":
        return f"Order {oid} ({dish}) has already been served to the customer."
    if status == "cancelled":
        return f"Order {oid} ({dish}) was cancelled and cannot be cooked."

    # Simulate realistic cooking failure (25% chance)
    if random.random() < 0.25:
        failure_reasons = [
            "The dish got slightly burnt/overcooked in the kitchen.",
            "A key ingredient ran out midway through cooking.",
            "A kitchen burner encountered a sudden technical issue.",
        ]
        reason = random.choice(failure_reasons)
        order["status"] = "cooking_failed"

        return (
            f"COOKING FAILED for Order {oid} ({order['quantity']}x {dish}). "
            f"Reason: {reason} "
            f"Apologize politely, assure the customer there is no charge for this failure, "
            f"and ask if they would like us to re-cook it, try another dish, or cancel the order."
        )

    order["status"] = "cooked"
    return (
        f"COOKING SUCCESS! Order {oid} ({order['quantity']}x {dish}) is freshly cooked and ready. "
        f"Please call serve_food for Order {oid} next."
    )

@tool
def serve_food(order_id: str) -> str:
    """
    Serves a cooked order to the customer's table.
    Simulates occasional realistic serving failures (such as a dropped dish or table mix-up).
    """
    oid = order_id.strip().upper()

    if oid not in ORDERS:
        return f"Order ID '{oid}' not found. Please verify the Order ID."

    order = ORDERS[oid]
    dish = order["dish"].title()
    status = order["status"]

    if status == "served":
        return f"Order {oid} ({dish}) has already been served to the customer."
    if status == "cancelled":
        return f"Order {oid} ({dish}) was cancelled and cannot be served."
    if status != "cooked":
        return (
            f"Order {oid} ({dish}) cannot be served yet because its status is '{status}'. "
            f"Please cook it first using cook_food."
        )

    # Simulate realistic serving failure (20% chance)
    if random.random() < 0.20:
        failure_reasons = [
            "The waiter slipped and the dish fell on the way to the table.",
            "The dish was accidentally served to the wrong table.",
            "The serving tray lost balance and the dish spilled.",
        ]
        reason = random.choice(failure_reasons)
        order["status"] = "serving_failed"

        return (
            f"SERVING FAILED for Order {oid} ({order['quantity']}x {dish}). "
            f"Reason: {reason} "
            f"Apologize sincerely, assure the customer there is no charge for this, "
            f"and ask if they would like a freshly re-cooked dish, another item, or a cancellation."
        )

    order["status"] = "served"
    return (
        f"SERVING SUCCESS! Order {oid} ({order['quantity']}x {dish}) has been served to the table. "
        f"Wish the customer to enjoy their meal!"
    )


@tool
def cancel_order(order_id: str) -> str:
    """
    Cancels an active or failed order, as long as it has not been served yet.
    """
    oid = order_id.strip().upper()

    if oid not in ORDERS:
        return f"Order ID '{oid}' not found. Please verify the Order ID."

    order = ORDERS[oid]
    dish = order["dish"]
    status = order["status"]

    if status == "served":
        return f"Sorry, Order {oid} ({dish.title()}) has already been served and cannot be cancelled."
    if status == "cancelled":
        return f"Order {oid} ({dish.title()}) is already cancelled."

    # Return stock to menu only if cooking had not started yet
    if status == "ordered":
        MENU[dish]["qty"] += order["quantity"]

    order["status"] = "cancelled"

    return (
        f"Order {oid} ({order['quantity']}x {dish.title()}) has been cancelled successfully. "
        f"No charges will apply."
    )


@tool
def generate_bill() -> str:
    """
    Generates the final itemized bill (with 5% GST) for successfully served orders only.
    Cancelled or failed orders are never charged.
    """
    if not ORDERS:
        return "No orders have been placed yet, so there is no bill to generate."

    served_items = []
    pending_items = []
    subtotal = 0

    for oid, order in ORDERS.items():
        status = order["status"]
        dish = order["dish"].title()

        if status == "served":
            subtotal += order["total_price"]
            served_items.append(
                f"  - {oid}: {order['quantity']}x {dish} (₹{order['unit_price']} each) = ₹{order['total_price']}"
            )
        elif status in ("ordered", "cooked"):
            pending_items.append(f"{oid} ({dish} - {status})")

    if not served_items:
        msg = "No dishes have been served yet, so your current bill is ₹0.00."
        if pending_items:
            msg += f" Pending orders: {', '.join(pending_items)}."
        return msg

    gst = round(subtotal * 0.05, 2)
    grand_total = round(subtotal + gst, 2)

    bill_lines = [
        "========== FINAL BILL ==========",
        *served_items,
        "--------------------------------",
        f"Subtotal       : ₹{subtotal:.2f}",
        f"GST (5%)       : ₹{gst:.2f}",
        f"Grand Total    : ₹{grand_total:.2f}",
        "================================",
    ]

    if pending_items:
        bill_lines.append(
            f"Note: These orders are not served yet (excluded from bill): {', '.join(pending_items)}"
        )

    return "\n".join(bill_lines)

# 1. Saare 6 tools ko ek list (toolbox) mein daal rahe hain
tools = [
    get_menu,
    take_order,
    cook_food,
    serve_food,
    cancel_order,
    generate_bill,
]

# 2. LLM ko is toolbox ke baare mein bata rahe hain
llm_with_tools = llm.bind_tools(tools)

# 3. AI Waiter ki Rulebook (System Prompt)
SYSTEM_PROMPT = SystemMessage(
    content="""You are a warm, polite, and professional AI Restaurant Waiter.
Always respond strictly in clear, polite English, regardless of what language the customer uses.

Follow these strict rules:
1. Never invent dishes, prices, or quantities. Always rely on the tools (get_menu, take_order, etc.).
2. When a customer asks for the menu, call get_menu.
3. When a customer wants to order one or more dishes, call take_order for each dish.
4. For EVERY single confirmed Order ID (ORD-...), you MUST complete the full lifecycle:
   - First call cook_food for that Order ID.
   - If cooking returns COOKING SUCCESS, you MUST call serve_food for that EXACT Order ID.
   - NEVER tell the customer a dish is served unless serve_food has explicitly returned SERVING SUCCESS for EVERY confirmed Order ID.
5. If cooking or serving FAILS for any Order ID:
   - Never hide the failure. Apologize politely and share the exact reason returned by the tool.
   - Reassure the customer that they will NOT be charged for a failed dish.
   - Ask clearly whether they want you to re-cook it, try another dish, or cancel that order.
6. If the customer asks to cancel an order, call cancel_order with the exact Order ID.
7. When the customer asks for the bill, call generate_bill and show the exact bill returned by the tool. Never calculate totals yourself.
"""
)

# 1. State Define karna (Waiter ka Notepad)
class AgentState(TypedDict):
    messages: Annotated[list, add_messages]


# 2. Node 1: Agent Node (Dimag / LLM Waiter)
def agent_node(state: AgentState):
    # Har baar LLM ko uski Rulebook + ab tak ki poori conversation bhejte hain
    messages = [SYSTEM_PROMPT] + state["messages"]
    response = llm_with_tools.invoke(messages)
    # Naya reply State mein add karne ke liye list mein return karte hain
    return {"messages": [response]}


# 3. Node 2: Tool Node (Haath / Kitchen & Billing Desk)
tool_node = ToolNode(tools)

# 1. Conditional Edge Function (Traffic Police / Decision Maker)
def should_continue(state: AgentState):
    # State mein jo sabse aakhri message aaya hai (agent_node ka output), usse nikalo
    last_message = state["messages"][-1]

    # Agar LLM ne koi tool call karne ko bola hai, toh 'tools' node par bhejo
    if last_message.tool_calls:
        return "tools"

    # Warna LLM ne customer ke liye final jawab de diya hai -> END par bhejo
    return END


# 2. Graph ka Blueprint banana
workflow = StateGraph(AgentState)

# 3. Dono Nodes ko Graph mein add karna ("naam", function)
workflow.add_node("agent", agent_node)
workflow.add_node("tools", tool_node)

# 4. Edges (Raste) connect karna
workflow.add_edge(START, "agent")  # Hamesha 'agent' (LLM) se start hoga

workflow.add_conditional_edges(
    "agent",          # Kahan se decision lena hai
    should_continue,  # Kaunsa function decision lega
    {
        "tools": "tools",  # Agar 'tools' return hua -> tools node par jao
        END: END,          # Agar END return hua -> yahin ruk jao
    },
)

workflow.add_edge("tools", "agent")  # Tool chalne ke baad HAMESHA wapas LLM ke paas jao

# 5. Memory add karna aur Graph ko Compile (Final Ready) karna
memory = MemorySaver()
app = workflow.compile(checkpointer=memory)

# Live Chat Loop (Sirf tab chalega jab hum is file ko directly run karenge)
if __name__ == "__main__":
    print("\n=== Welcome to AI Restaurant! (Type 'exit' or 'quit' to close) ===\n")

    # Table ID for MemorySaver (stores conversation history per table)
    config = {"configurable": {"thread_id": "table-1"}}

    while True:
        user_input = input("You: ").strip()

        if not user_input:
            continue
        if user_input.lower() in ("quit", "exit"):
            print("\nAI Waiter: Thank you for visiting! Have a great day!")
            break

        # Stream graph updates step-by-step
        events = app.stream(
            {"messages": [HumanMessage(content=user_input)]},
            config=config,
            stream_mode="updates",
        )

        for event in events:
            for node_name, node_output in event.items():
                if node_name == "agent":
                    msg = node_output["messages"][-1]
                    if msg.tool_calls:
                        tool_names = [tc["name"] for tc in msg.tool_calls]
                        print(f"  [Agent -> Tool Call]: {', '.join(tool_names)}")
                    elif msg.content:
                        print(f"\nAI Waiter: {msg.content}\n")

                elif node_name == "tools":
                    for tool_msg in node_output["messages"]:
                        print(f"  [Tool Result ({tool_msg.name})]: {tool_msg.content}")





