import { Loader2 } from "lucide-react";

export function LoadingSkeleton({ isWakingUp }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading city dashboard">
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

      {/* Top Summary Strip skeleton */}
      <div className="panel p-4 h-24 flex items-center justify-between gap-4">
        <div className="h-16 w-16 rounded-full bg-[#E2E8F0] shrink-0" />
        <div className="grid grid-cols-3 gap-4 flex-1 max-w-xl">
          <div className="h-12 bg-[#E2E8F0] rounded" />
          <div className="h-12 bg-[#E2E8F0] rounded" />
          <div className="h-12 bg-[#E2E8F0] rounded" />
        </div>
        <div className="hidden lg:flex gap-2">
          <div className="h-8 w-20 bg-[#E2E8F0] rounded" />
          <div className="h-8 w-20 bg-[#E2E8F0] rounded" />
          <div className="h-8 w-20 bg-[#E2E8F0] rounded" />
          <div className="h-8 w-20 bg-[#E2E8F0] rounded" />
        </div>
      </div>

      {/* Control Room Center: 3D Map + Right Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 panel p-4 h-[440px] sm:h-[520px] space-y-3">
          <div className="h-5 w-40 bg-[#E2E8F0] rounded" />
          <div className="h-[360px] sm:h-[440px] bg-[#E2E8F0] rounded" />
        </div>
        <div className="hidden lg:block lg:col-span-4 panel p-4 h-[520px] space-y-4">
          <div className="h-5 w-36 bg-[#E2E8F0] rounded" />
          <div className="h-24 bg-[#E2E8F0] rounded" />
          <div className="h-12 bg-[#E2E8F0] rounded" />
          <div className="h-28 bg-[#E2E8F0] rounded" />
        </div>
      </div>
    </div>
  );
}
