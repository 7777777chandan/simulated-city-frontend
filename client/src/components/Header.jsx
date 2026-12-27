import { formatTime } from "../utils/levels";

export function Header({
  isConnectionLost,
  isInitialLoading,
  lastUpdated,
  activeEventsCount,
  firstAlertDistrictId,
  onFocusDistrict,
  isReplaying,
  onBackToLive,
}) {
  return (
    <header className="panel px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 min-w-0">
        <h1 className="text-lg sm:text-xl font-semibold text-[#0F172A]">
          CityPulse
        </h1>
        <p className="text-xs sm:text-sm text-[#475569]">
          {lastUpdated ? `Updated ${formatTime(lastUpdated)}` : "Connecting to server"}
        </p>
        {activeEventsCount > 0 && (
          <button
            type="button"
            onClick={() => firstAlertDistrictId && onFocusDistrict?.(firstAlertDistrictId)}
            className="text-xs sm:text-sm font-semibold text-[#92400E] hover:underline cursor-pointer"
          >
            {activeEventsCount} active {activeEventsCount === 1 ? "alert" : "alerts"}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {isReplaying && (
          <button
            type="button"
            onClick={onBackToLive}
            className="control-radius px-2.5 py-1 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
          >
            Past — Back to live
          </button>
        )}

        {isConnectionLost ? (
          <span
            role="status"
            className="control-radius px-2.5 py-1 text-xs font-semibold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]"
          >
            Connection lost
          </span>
        ) : isInitialLoading ? (
          <span
            role="status"
            className="control-radius px-2.5 py-1 text-xs font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]"
          >
            Connecting
          </span>
        ) : (
          <span
            role="status"
            className="control-radius px-2.5 py-1 text-xs font-semibold bg-[#ECFDF5] text-[#166534] border border-[#BBF7D0]"
          >
            Connected (2s)
          </span>
        )}
      </div>
    </header>
  );
}
