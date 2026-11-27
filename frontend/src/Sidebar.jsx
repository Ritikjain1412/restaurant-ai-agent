import { useState } from "react";
import {
  ChefHat,
  Receipt,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
} from "lucide-react";

function StatusBadge({ status }) {
  const styles = {
    served: {
      cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      icon: CheckCircle2,
      label: "Served",
    },
    cooked: {
      cls: "bg-sky-500/15 text-sky-300 border-sky-500/30",
      icon: ChefHat,
      label: "Cooked",
    },
    ordered: {
      cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      icon: Clock,
      label: "Ordered",
    },
    cooking_failed: {
      cls: "bg-rose-500/15 text-rose-300 border-rose-500/30",
      icon: AlertTriangle,
      label: "Cook Failed",
    },
    serving_failed: {
      cls: "bg-rose-500/15 text-rose-300 border-rose-500/30",
      icon: AlertTriangle,
      label: "Serve Failed",
    },
    cancelled: {
      cls: "bg-slate-700/40 text-slate-400 border-slate-600/40",
      icon: XCircle,
      label: "Cancelled",
    },
  };

  const config = styles[status] || styles.ordered;
  const Icon = config.icon;

  return (
    <span
      className={
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border " +
        config.cls
      }
    >
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
}

export default function Sidebar({ menu, orders, loading, onRequestBill }) {
  const [activeTab, setActiveTab] = useState("menu");

  const groupedMenu = Object.entries(menu).reduce((acc, [dish, info]) => {
    const cat = info.category || "Specials";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push({ dish, ...info });
    return acc;
  }, {});

  const orderList = Object.entries(orders);
  const servedSubtotal = orderList.reduce(
    (sum, [, o]) => (o.status === "served" ? sum + o.total_price : sum),
    0
  );

  return (
    <aside className="lg:col-span-4 flex flex-col min-h-[420px] lg:min-h-0 rounded-2xl bg-[#0c1322]/90 border border-slate-800/90 shadow-2xl overflow-hidden">
      <div className="grid grid-cols-2 p-2 gap-1.5 border-b border-slate-800/90 bg-[#090f1c]">
        <button
          type="button"
          onClick={() => setActiveTab("menu")}
          className={
            "flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition cursor-pointer " +
            (activeTab === "menu"
              ? "bg-sky-400/15 text-sky-300 border border-sky-400/30"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900")
          }
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Live Menu</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={
            "flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition cursor-pointer " +
            (activeTab === "orders"
              ? "bg-sky-400/15 text-sky-300 border border-sky-400/30"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900")
          }
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Orders ({orderList.length})</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === "menu" ? (
          Object.keys(groupedMenu).length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-10">
              Loading live menu from kitchen...
            </p>
          ) : (
            Object.entries(groupedMenu).map(([category, items]) => (
              <div key={category} className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-sky-400/90 px-1">
                  {category}
                </h3>
                <div className="space-y-1.5">
                  {items.map((item) => {
                    const outOfStock = item.qty === 0;
                    return (
                      <div
                        key={item.dish}
                        className={
                          "flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition " +
                          (outOfStock
                            ? "bg-slate-900/40 border-slate-800/60 opacity-60"
                            : "bg-slate-900/80 border-slate-800 hover:border-slate-700")
                        }
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-100 capitalize truncate">
                            {item.dish}
                          </p>
                          <p className="text-xs text-slate-400">₹{item.price}</p>
                        </div>

                        {outOfStock ? (
                          <span className="shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            Out of Stock
                          </span>
                        ) : (
                          <span className="shrink-0 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                            {item.qty} left
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )
        ) : orderList.length === 0 ? (
          <div className="text-center py-14 space-y-2">
            <ChefHat className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-400">No orders yet</p>
            <p className="text-xs text-slate-500">
              Place an order in the chat to track live kitchen status here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {orderList.map(([oid, order]) => (
              <div
                key={oid}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-sky-300">
                    {oid}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-200 capitalize">
                    {order.quantity}x {order.dish}
                  </span>
                  <span
                    className={
                      "font-medium " +
                      (order.status === "served"
                        ? "text-white"
                        : "text-slate-500 line-through")
                    }
                  >
                    ₹{order.total_price}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 p-4 border-t border-slate-800/90 bg-[#090f1c] flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
            Served Subtotal (+5% GST)
          </p>
          <p className="text-base font-bold text-white">
            ₹{(servedSubtotal * 1.05).toFixed(2)}
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onRequestBill}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-sky-400/20 hover:text-sky-300 text-slate-200 border border-slate-700 hover:border-sky-400/40 transition cursor-pointer disabled:opacity-40"
        >
          Get Bill
        </button>
      </div>
    </aside>
  );
}
