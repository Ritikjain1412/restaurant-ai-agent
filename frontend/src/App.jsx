import { useState, useEffect, useRef } from "react";
import {
  UtensilsCrossed,
  Send,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Terminal,
  Loader2,
} from "lucide-react";
import Sidebar from "./Sidebar";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const QUICK_PROMPTS = [
  "Show me today's menu",
  "Order 2 Paneer Tikka and 2 Butter Naan",
  "Order 1 Brownie with Ice Cream",
  "Please bring the final bill",
];

function FormattedText({ text }) {
  const isBill = text.includes("FINAL BILL") || text.includes("==========");
  if (isBill) {
    return (
      <div className="whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed text-slate-200 bg-[#070b14]/80 border border-slate-700/70 rounded-xl p-3.5 overflow-x-auto">
        {text}
      </div>
    );
  }

  const parts = text.split(/(\*\*.*?\*\*)/g);
  return (
    <div className="whitespace-pre-wrap leading-relaxed text-sm sm:text-[15px]">
      {parts.map((part, idx) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={idx} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </div>
  );
}

function AgentStepsDropdown({ steps }) {
  const [open, setOpen] = useState(false);
  if (!steps || steps.length === 0) return null;

  const toolCallCount = steps.filter((s) => s.type === "tool_call").length;

  return (
    <div className="mb-2.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900/90 hover:bg-slate-800/90 text-slate-300 border border-slate-700/70 transition cursor-pointer"
      >
        <Terminal className="w-3.5 h-3.5 text-sky-400" />
        <span>
          Kitchen &amp; Agent Activity ({toolCallCount}{" "}
          {toolCallCount === 1 ? "tool" : "tools"})
        </span>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="mt-2 rounded-xl bg-[#090f1d] border border-slate-800 p-3 space-y-2 text-xs">
          {steps.map((step, i) => {
            if (step.type === "tool_call") {
              const argsText =
                step.args && Object.keys(step.args).length > 0
                  ? JSON.stringify(step.args)
                  : "";
              return (
                <div
                  key={i}
                  className="flex items-start gap-2 text-sky-300 font-mono"
                >
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[10px] uppercase tracking-wider shrink-0">
                    Call
                  </span>
                  <span className="break-all">
                    {step.tool}({argsText})
                  </span>
                </div>
              );
            }

            const content = step.content || "";
            const isFail =
              content.includes("FAILED") ||
              content.includes("Sorry") ||
              content.includes("Not available");
            const isSuccess =
              content.includes("SUCCESS") || content.includes("confirmed");

            const colorClass = isFail
              ? "border-rose-500/70 text-rose-300"
              : isSuccess
              ? "border-emerald-500/70 text-emerald-300"
              : "border-slate-600 text-slate-300";

            return (
              <div
                key={i}
                className={
                  "pl-3 border-l-2 py-0.5 leading-relaxed whitespace-pre-wrap " +
                  colorClass
                }
              >
                <span className="text-[10px] uppercase tracking-wider text-slate-500 mr-1.5 font-mono">
                  [{step.tool}]
                </span>
                {content}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [threadId, setThreadId] = useState(
    () => "table-" + Math.floor(100 + Math.random() * 900)
  );
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Welcome to **BistroAI**! I am your autonomous AI Waiter.\n\nAsk me for today's menu, place an order, cancel items, or request your bill whenever you are ready.",
      steps: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [menu, setMenu] = useState({});
  const [orders, setOrders] = useState({});
  const [backendOnline, setBackendOnline] = useState(true);

  const chatEndRef = useRef(null);

  const fetchState = async () => {
    try {
      const res = await fetch(API_BASE + "/reset", { method: "POST" });
      if (!res.ok) throw new Error("Failed to fetch state");
      const data = await res.json();
      setMenu(data.menu || {});
      setOrders(data.orders || {});
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (textOverride) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(API_BASE + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, thread_id: threadId }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Server error");
      }

      const data = await res.json();
      setBackendOnline(true);
      setMenu(data.menu || {});
      setOrders(data.orders || {});

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "Done!",
          steps: data.steps || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I could not connect to the kitchen server (" +
            err.message +
            "). Please make sure the FastAPI backend is running.",
          steps: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (resetting || loading) return;
    setResetting(true);
    try {
      const res = await fetch(API_BASE + "/reset", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setMenu(data.menu || {});
        setOrders(data.orders || {});
        setThreadId("table-" + Math.floor(100 + Math.random() * 900));
        setMessages([
          {
            role: "assistant",
            content:
              "Fresh table ready! All menu stock has been restocked. What would you like to enjoy today?",
            steps: [],
          },
        ]);
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#070b14] text-slate-100">
      <header className="shrink-0 border-b border-slate-800/80 bg-[#0b1120]/90 backdrop-blur-md px-4 sm:px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400/25 to-indigo-500/25 border border-sky-400/30 flex items-center justify-center shadow-lg shadow-sky-500/10">
              <UtensilsCrossed className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold tracking-tight text-white">
                  BistroAI
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-sky-400/10 text-sky-300 border border-sky-400/25">
                  <Sparkles className="w-3 h-3" />
                  LangGraph Agent
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Autonomous Waiter | Kitchen Workflow &amp; Smart Billing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
              <span
                className={
                  "w-2 h-2 rounded-full " +
                  (backendOnline
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : "bg-rose-500")
                }
              />
              <span>
                {backendOnline ? "Live | " + threadId : "Backend Offline"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={resetting || loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw
                className={
                  "w-3.5 h-3.5 text-sky-400 " +
                  (resetting ? "animate-spin" : "")
                }
              />
              <span>New Table</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-5 overflow-hidden">
        <section className="lg:col-span-8 flex flex-col min-h-[70vh] lg:min-h-0 rounded-2xl bg-[#0c1322]/90 border border-slate-800/90 shadow-2xl overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={
                  "flex flex-col " +
                  (msg.role === "user" ? "items-end" : "items-start")
                }
              >
                <span className="text-[11px] font-medium text-slate-500 mb-1.5 px-1">
                  {msg.role === "user" ? "You" : "BistroAI Waiter"}
                </span>

                {msg.role === "assistant" && (
                  <div className="max-w-[92%] sm:max-w-[85%]">
                    <AgentStepsDropdown steps={msg.steps} />
                    <div className="rounded-2xl rounded-tl-sm bg-slate-900/95 border border-slate-800 px-4 py-3.5 text-slate-200 shadow-md">
                      <FormattedText text={msg.content} />
                    </div>
                  </div>
                )}

                {msg.role === "user" && (
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-sky-400/20 border border-sky-400/35 px-4 py-3 text-sky-50 shadow-md shadow-sky-950/30">
                    <FormattedText text={msg.content} />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex flex-col items-start">
                <span className="text-[11px] font-medium text-slate-500 mb-1.5 px-1">
                  BistroAI Waiter
                </span>
                <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm bg-slate-900/95 border border-slate-800 px-4 py-3 text-sm text-slate-300">
                  <Loader2 className="w-4 h-4 text-sky-400 animate-spin" />
                  <span>Coordinating with kitchen &amp; tools...</span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <div className="px-4 sm:px-6 pb-2.5 flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(prompt)}
                className="text-xs px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-sky-400/15 hover:text-sky-300 hover:border-sky-400/35 text-slate-400 border border-slate-800 transition cursor-pointer disabled:opacity-40"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 sm:p-4 border-t border-slate-800/90 bg-[#090f1c]"
          >
            <div className="flex items-center gap-2.5 bg-slate-900/90 border border-slate-700/80 focus-within:border-sky-400/60 rounded-xl px-3.5 py-2 transition">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for menu, order dishes, cancel an item, or request the bill..."
                disabled={loading}
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </section>

        <Sidebar
          menu={menu}
          orders={orders}
          loading={loading}
          onRequestBill={() => sendMessage("Please generate my final bill")}
        />
      </main>
    </div>
  );
}
