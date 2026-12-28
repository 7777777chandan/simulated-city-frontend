const FILTERS = [
  { id: "all", label: "All" },
  { id: "events", label: "Active events" },
  { id: "power_off", label: "Power off" },
  { id: "high_stress", label: "High stress" },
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
    <div className="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-[#0F172A] mr-1">
          Districts ({visibleCount}/{totalCount})
        </span>
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={active}
              onClick={() => onFilterChange(f.id)}
              className={[
                "control-radius px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer",
                active
                  ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                  : "bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] active:bg-[#DBEAFE]",
              ].join(" ")}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155]">
        <span>Sort by</span>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="control-radius bg-white border border-[#CBD5E1] px-2.5 py-1 text-xs font-normal text-[#0F172A] cursor-pointer"
        >
          <option value="default">Default order</option>
          <option value="traffic">Highest traffic</option>
          <option value="pollution">Highest pollution</option>
          <option value="power">Lowest power</option>
        </select>
      </label>
    </div>
  );
}
