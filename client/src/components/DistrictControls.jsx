import { ArrowUpDown, Filter } from "lucide-react";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "events", label: "Active Events" },
  { id: "power_off", label: "Power Off" },
  { id: "high_stress", label: "High Stress" },
];

export function DistrictControls({
  filter,
  onFilterChange,
  sortBy,
  onSortChange,
  visibleCount,
  totalCount,
}) {
  return (
    <div className="glass-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 mr-1">
          <Filter className="w-3.5 h-3.5 text-cyan-300" />
          Districts ({visibleCount}/{totalCount})
        </span>
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={[
                "px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer",
                active
                  ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
                  : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200",
              ].join(" ")}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-slate-300">
        <ArrowUpDown className="w-3.5 h-3.5 text-violet-300" />
        <span>Sort:</span>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="bg-slate-900/90 border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer"
        >
          <option value="default">Default Order</option>
          <option value="traffic">Highest Traffic</option>
          <option value="pollution">Highest Pollution</option>
          <option value="power">Lowest Power</option>
        </select>
      </label>
    </div>
  );
}
