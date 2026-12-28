export function DistrictSparkline({ series = [] }) {
  if (!series || series.length < 2) {
    return (
      <div className="text-xs text-[#475569] py-2">
        Collecting district trend samples...
      </div>
    );
  }

  const width = 240;
  const height = 44;
  const pad = 4;

  const toPoints = (key) =>
    series
      .map((pt, idx) => {
        const x = pad + (idx / (series.length - 1)) * (width - pad * 2);
        const y = height - pad - ((pt[key] || 0) / 100) * (height - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-[#475569]">
        <span>Collected trend ({series.length} polls)</span>
        <span className="flex items-center gap-2.5 font-semibold">
          <span className="text-[#92400E]">Traffic</span>
          <span className="text-[#991B1B]">Pollution</span>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-11 bg-[#F8FAFC] border border-[#E2E8F0] control-radius"
        role="img"
        aria-label="Recent traffic and pollution trend"
      >
        <line x1={pad} y1={height - pad - 0.4 * (height - pad * 2)} x2={width - pad} y2={height - pad - 0.4 * (height - pad * 2)} stroke="#E2E8F0" strokeDasharray="2 2" />
        <line x1={pad} y1={height - pad - 0.7 * (height - pad * 2)} x2={width - pad} y2={height - pad - 0.7 * (height - pad * 2)} stroke="#E2E8F0" strokeDasharray="2 2" />
        <polyline
          fill="none"
          stroke="#B45309"
          strokeWidth="1.75"
          points={toPoints("traffic")}
        />
        <polyline
          fill="none"
          stroke="#B91C1C"
          strokeWidth="1.75"
          points={toPoints("pollution")}
        />
      </svg>
    </div>
  );
}
