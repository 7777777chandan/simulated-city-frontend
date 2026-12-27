import { AlertTriangle, History, List, Map } from "lucide-react";

const TABS = [
  { id: "city", label: "City", icon: Map },
  { id: "alerts", label: "Alerts", icon: AlertTriangle },
  { id: "history", label: "History", icon: History },
  { id: "log", label: "Log", icon: List },
];

export function MobileBottomNav({ activeTab, onSelectTab, alertCount = 0 }) {
  return (
    <nav
      aria-label="Mobile section navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-[#D0D8E2] grid grid-cols-4"
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onSelectTab(id)}
            className={[
              "min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer",
              active ? "text-[#1D4ED8] bg-[#EFF6FF]" : "text-[#475569]",
            ].join(" ")}
          >
            <span className="relative">
              <Icon className="w-4 h-4" aria-hidden="true" />
              {id === "alerts" && alertCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 text-[10px] px-1 rounded bg-[#B45309] text-white tabular-nums">
                  {alertCount}
                </span>
              )}
            </span>
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
