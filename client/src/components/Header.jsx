import { Bell, HelpCircle, Moon, RotateCcw, Search, Sun, Volume2, VolumeX } from "lucide-react";
import { getCityStatusLine } from "../utils/advisor";
import { formatTime } from "../utils/levels";

export function Header({
  districts = [],
  isConnectionLost,
  isInitialLoading,
  lastUpdated,
  responseTimeMs,
  activeEventsCount,
  firstAlertDistrictId,
  onFocusDistrict,
  isReplaying,
  onBackToLive,
  isEvening,
  onToggleEvening,
  spacing,
  onToggleSpacing,
  soundEnabled,
  onToggleSound,
  alertHistoryCount,
  onOpenNotifications,
  onOpenSearch,
  onOpenHelp,
  onResetLayout,
}) {
  const statusLine = getCityStatusLine(districts);

  return (
    <header className="panel px-3.5 py-2.5 sm:px-4 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
        <h1 className="text-base sm:text-lg font-semibold text-[#0F172A]">CityPulse</h1>

        <span
          className="text-xs font-semibold truncate max-w-[340px]"
          style={{
            color:
              statusLine.tone === "high"
                ? "#991B1B"
                : statusLine.tone === "medium"
                ? "#92400E"
                : statusLine.tone === "good"
                ? "#166534"
                : "#475569",
          }}
        >
          {statusLine.text}
        </span>

        <p className="text-xs text-[#475569] tabular-nums shrink-0">
          {lastUpdated
            ? `Updated ${formatTime(lastUpdated)}${responseTimeMs ? ` (${responseTimeMs} ms)` : ""}`
            : "Connecting"}
        </p>

        {activeEventsCount > 0 && (
          <button
            type="button"
            onClick={() => firstAlertDistrictId && onFocusDistrict?.(firstAlertDistrictId)}
            title="Jump camera to active alert district"
            className="text-xs font-semibold text-[#92400E] hover:underline shrink-0 cursor-pointer"
          >
            {activeEventsCount} {activeEventsCount === 1 ? "alert" : "alerts"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {isReplaying && (
          <button
            type="button"
            onClick={onBackToLive}
            className="control-radius min-h-[36px] sm:min-h-0 px-2.5 py-1 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
          >
            Past — Back to live
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSearch}
          title="Command search (Ctrl+K)"
          aria-label="Open command search (Ctrl+K)"
          className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Search</span>
          <span className="hidden lg:inline text-[11px] text-[#475569]">Ctrl+K</span>
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          title="Open alert history drawer"
          aria-label={`Notifications (${alertHistoryCount})`}
          className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="tabular-nums">{alertHistoryCount}</span>
        </button>

        <button
          type="button"
          aria-pressed={isEvening}
          onClick={onToggleEvening}
          title="Toggle daylight and soft evening lighting"
          className={[
            "control-radius min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border cursor-pointer",
            isEvening
              ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
              : "bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]",
          ].join(" ")}
        >
          {isEvening ? <Moon className="w-3.5 h-3.5" aria-hidden="true" /> : <Sun className="w-3.5 h-3.5" aria-hidden="true" />}
          <span className="hidden sm:inline">{isEvening ? "Evening" : "Daylight"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSpacing}
          title="Switch between comfortable and compact spacing"
          className="hidden sm:inline-flex control-radius px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          {spacing === "compact" ? "Compact" : "Comfortable"}
        </button>

        <button
          type="button"
          aria-pressed={soundEnabled}
          onClick={onToggleSound}
          title={soundEnabled ? "Mute gentle sounds" : "Enable gentle sounds"}
          aria-label={soundEnabled ? "Mute gentle sounds" : "Enable gentle sounds"}
          className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center px-2 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onResetLayout}
          title="Reset layout panels and spacing to default"
          aria-label="Reset layout"
          className="hidden md:inline-flex control-radius items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset layout</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Help and keyboard shortcuts"
          aria-label="Open help and keyboard shortcuts"
          className="control-radius min-h-[36px] sm:min-h-0 inline-flex items-center px-2 py-1 text-xs font-semibold bg-white hover:bg-[#EFF6FF] text-[#334155] hover:text-[#1D4ED8] border border-[#CBD5E1] cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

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
