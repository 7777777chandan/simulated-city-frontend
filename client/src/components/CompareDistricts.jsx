import { getDistrictAdvice } from "../utils/advisor";
import { getLevelInfo } from "../utils/levels";

export function CompareDistricts({ districts = [], onSelectDistrict }) {
  if (!districts.length) return null;

  return (
    <section aria-label="Compare districts side by side" className="panel p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-[#0F172A]">Compare districts</h2>
        <p className="text-xs text-[#475569]">Click any district name to focus it in 3D</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E8F0] text-[#475569]">
              <th className="py-2 pr-3 font-semibold">District</th>
              <th className="py-2 px-3 font-semibold">Traffic</th>
              <th className="py-2 px-3 font-semibold">Power</th>
              <th className="py-2 px-3 font-semibold">Pollution</th>
              <th className="py-2 px-3 font-semibold">Grid</th>
              <th className="py-2 px-3 font-semibold">Active event</th>
              <th className="py-2 pl-3 font-semibold">Advisor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {districts.map((d) => {
              const t = getLevelInfo(d.traffic);
              const p = getLevelInfo(d.power);
              const pol = getLevelInfo(d.pollution);
              const advice = getDistrictAdvice(d);

              return (
                <tr key={d.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 pr-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => onSelectDistrict?.(d.id)}
                      className="text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      {d.name}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums font-semibold" style={{ color: t.textColor }}>
                    {d.traffic} ({t.label})
                  </td>
                  <td className="py-2.5 px-3 tabular-nums font-semibold" style={{ color: p.textColor }}>
                    {d.power} ({p.label})
                  </td>
                  <td className="py-2.5 px-3 tabular-nums font-semibold" style={{ color: pol.textColor }}>
                    {d.pollution} ({pol.label})
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                    {d.powerOn ? "On" : "Off"}
                  </td>
                  <td className="py-2.5 px-3">
                    {d.activeEvent ? (
                      <span
                        className="font-semibold"
                        style={{
                          color: d.activeEvent.type === "TRAFFIC_JAM" ? "#92400E" : "#991B1B",
                        }}
                      >
                        {d.activeEvent.type === "TRAFFIC_JAM" ? "Traffic jam" : "Power outage"}
                      </span>
                    ) : (
                      <span className="text-[#475569]">None</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-3 text-[#334155]">{advice?.label}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
