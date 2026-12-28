import { WifiOff } from "lucide-react";

export function ConnectionBanner({ visible }) {
  if (!visible) return null;

  return (
    <div
      role="alert"
      className="panel border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[#991B1B]"
    >
      <div className="flex items-center gap-3">
        <WifiOff className="w-4 h-4 shrink-0 text-[#991B1B]" />
        <div>
          <p className="text-sm font-semibold">
            Connection lost — showing last known data
          </p>
          <p className="text-xs text-[#7F1D1D]">
            Actions are disabled until the server responds. Retrying automatically every 2 seconds.
          </p>
        </div>
      </div>
      <span className="control-radius text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] border border-[#FECACA] px-2.5 py-1">
        Retrying
      </span>
    </div>
  );
}
