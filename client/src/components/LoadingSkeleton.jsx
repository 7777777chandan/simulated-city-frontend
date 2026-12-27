import { Loader2 } from "lucide-react";

export function LoadingSkeleton({ isWakingUp }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading city dashboard">
      {isWakingUp && (
        <div
          role="status"
          className="panel border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 flex items-center gap-3 text-[#1E3A8A]"
        >
          <Loader2 className="w-4 h-4 text-[#1D4ED8] animate-spin shrink-0" />
          <div>
            <p className="text-sm font-semibold">
              Waking up the city, this can take about a minute
            </p>
            <p className="text-xs text-[#1E40AF]">
              Retrying automatically until the server responds.
            </p>
          </div>
        </div>
      )}

      {/* Top row matching CitySummary + CityMap + EventLog */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 panel p-5 h-72 space-y-4">
          <div className="h-4 w-32 bg-[#E2E8F0] rounded" />
          <div className="h-28 w-28 rounded-full bg-[#E2E8F0]" />
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="h-10 bg-[#E2E8F0] rounded" />
            <div className="h-10 bg-[#E2E8F0] rounded" />
            <div className="h-10 bg-[#E2E8F0] rounded" />
          </div>
        </div>
        <div className="lg:col-span-5 panel p-5 h-72 space-y-3">
          <div className="h-4 w-36 bg-[#E2E8F0] rounded" />
          <div className="h-56 bg-[#E2E8F0] rounded" />
        </div>
        <div className="lg:col-span-3 panel p-5 h-72 space-y-3">
          <div className="h-4 w-24 bg-[#E2E8F0] rounded" />
          <div className="h-10 bg-[#E2E8F0] rounded" />
          <div className="h-10 bg-[#E2E8F0] rounded" />
          <div className="h-10 bg-[#E2E8F0] rounded" />
        </div>
      </div>

      {/* 4 District cards row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="panel p-5 h-56 space-y-3">
            <div className="h-5 w-28 bg-[#E2E8F0] rounded" />
            <div className="h-2.5 w-full bg-[#E2E8F0] rounded" />
            <div className="h-2.5 w-full bg-[#E2E8F0] rounded" />
            <div className="h-2.5 w-full bg-[#E2E8F0] rounded" />
            <div className="grid grid-cols-3 gap-2 pt-3">
              <div className="h-10 bg-[#E2E8F0] rounded" />
              <div className="h-10 bg-[#E2E8F0] rounded" />
              <div className="h-10 bg-[#E2E8F0] rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
