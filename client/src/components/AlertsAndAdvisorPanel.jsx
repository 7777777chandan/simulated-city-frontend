import { AlertTriangle, Play, Square, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { getDistrictAdvice } from "../utils/advisor";
import { formatDuration } from "../utils/levels";

const CHALLENGE_DURATION_SEC = 120;
const CHALLENGE_TARGET_HAPPINESS = 65;

export function AlertsAndAdvisorPanel({
  districts = [],
  happiness = 0,
  onFocusDistrict,
  isReplaying = false,
}) {
  const [now, setNow] = useState(() => Date.now());
  const [challengeState, setChallengeState] = useState("idle"); // "idle" | "running" | "won" | "lost"
  const [challengeLeftSec, setChallengeLeftSec] = useState(CHALLENGE_DURATION_SEC);

  // Active alerts sorted longest-first
  const activeAlerts = districts
    .filter((d) => Boolean(d.activeEvent))
    .sort((a, b) => a.activeEvent.startedAt - b.activeEvent.startedAt);

  useEffect(() => {
    if (activeAlerts.length === 0) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeAlerts.length]);

  useEffect(() => {
    if (challengeState !== "running") return undefined;
    const id = setInterval(() => {
      setChallengeLeftSec((prev) => {
        if (happiness < CHALLENGE_TARGET_HAPPINESS) {
          setChallengeState("lost");
          return 0;
        }
        if (prev <= 1) {
          setChallengeState("won");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [challengeState, happiness]);

  const startChallenge = () => {
    setChallengeLeftSec(CHALLENGE_DURATION_SEC);
    setChallengeState("running");
  };

  const stopChallenge = () => {
    setChallengeState("idle");
    setChallengeLeftSec(CHALLENGE_DURATION_SEC);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Active Alerts (longest first) */}
      <section aria-label="Active alerts" className="lg:col-span-5 panel p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">Active alerts (longest first)</h2>
          <span className="text-xs font-semibold tabular-nums text-[#475569]">
            {activeAlerts.length} active
          </span>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] control-radius">
            No active alerts. All districts are clear.
          </div>
        ) : (
          <ul className="space-y-2">
            {activeAlerts.map((d) => {
              const isJam = d.activeEvent.type === "TRAFFIC_JAM";
              return (
                <li
                  key={d.activeEvent.id}
                  className="control-radius p-2.5 border flex items-center justify-between gap-2 text-xs"
                  style={
                    isJam
                      ? { backgroundColor: "#FFFBEB", borderColor: "#FDE68A", color: "#92400E" }
                      : { backgroundColor: "#FEF2F2", borderColor: "#FECACA", color: "#991B1B" }
                  }
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {isJam ? "Traffic jam" : "Power outage"} in {d.name}
                      </p>
                      <p className="tabular-nums opacity-90">
                        Active {formatDuration(d.activeEvent.startedAt, now)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFocusDistrict?.(d.id)}
                    className="control-radius px-2.5 py-1 bg-white text-[#1D4ED8] border border-[#CBD5E1] font-semibold hover:bg-[#EFF6FF] shrink-0 cursor-pointer"
                  >
                    Jump
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* City Advisor */}
      <section aria-label="City advisor" className="lg:col-span-4 panel p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">Advisor</h2>
          <span className="text-xs text-[#475569]">Manual suggestions only</span>
        </div>

        <ul className="divide-y divide-[#E2E8F0]">
          {districts.map((d) => {
            const advice = getDistrictAdvice(d);
            return (
              <li key={d.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onFocusDistrict?.(d.id)}
                    className="font-semibold text-[#0F172A] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    {d.name}
                  </button>
                  <p className="text-[#475569] leading-snug">{advice.reason}</p>
                </div>
                <span
                  className="font-semibold shrink-0"
                  style={{
                    color:
                      advice.priority === "urgent"
                        ? "#991B1B"
                        : advice.priority === "recommended"
                        ? "#92400E"
                        : "#166534",
                  }}
                >
                  {advice.label}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Mayor Challenge */}
      <section aria-label="Mayor challenge" className="lg:col-span-3 panel p-4 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0F172A]">Mayor challenge</h2>
          </div>
          <p className="text-xs text-[#475569] leading-snug">
            Keep city happiness at {CHALLENGE_TARGET_HAPPINESS}+ for 2 minutes using real actions only.
          </p>
        </div>

        <div className="control-radius bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-center space-y-1">
          <div className="text-xl font-semibold text-[#0F172A] tabular-nums">
            {Math.floor(challengeLeftSec / 60)}:{String(challengeLeftSec % 60).padStart(2, "0")}
          </div>
          <div className="text-xs font-semibold">
            {challengeState === "idle" && (
              <span className="text-[#475569]">Ready (current happiness: {happiness})</span>
            )}
            {challengeState === "running" && (
              <span className="text-[#166534]">
                Holding at {happiness}/{CHALLENGE_TARGET_HAPPINESS}
              </span>
            )}
            {challengeState === "won" && (
              <span className="text-[#166534]">Challenge complete — target held for 2:00</span>
            )}
            {challengeState === "lost" && (
              <span className="text-[#991B1B]">
                Challenge ended — happiness dropped below {CHALLENGE_TARGET_HAPPINESS}
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {challengeState === "running" ? (
            <button
              type="button"
              onClick={stopChallenge}
              className="control-radius w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white hover:bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop challenge
            </button>
          ) : (
            <button
              type="button"
              disabled={isReplaying}
              onClick={startChallenge}
              className="control-radius w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white disabled:bg-[#94A3B8] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {challengeState === "idle" ? "Start challenge" : "Try again"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
