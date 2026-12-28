import { ChartLine, List, Map as MapIcon, WifiOff } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { postDistrictAction } from "./api/cityApi";
import { DISTRICT_IDS } from "./city/world";
import { AlertDrawer } from "./components/AlertDrawer";
import { AlertStack } from "./components/AlertStack";
import { CommandPalette } from "./components/CommandPalette";
import { Compare } from "./components/Compare";
import { DistrictCard } from "./components/DistrictCard";
import { EventLog } from "./components/EventLog";
import { Happiness } from "./components/Happiness";
import { Help } from "./components/Help";
import { Inspector } from "./components/Inspector";
import { MayorChallenge } from "./components/MayorChallenge";
import { SectionErrorBoundary } from "./components/SectionErrorBoundary";
import { Stage } from "./components/Stage";
import { Toolbar } from "./components/Toolbar";
import { useCityHistory } from "./hooks/useCityHistory";
import { useCityPolling } from "./hooks/useCityPolling";
import { useEventsLog } from "./hooks/useEventsLog";
import { useLocalPrefs } from "./hooks/useLocalPrefs";
import { useMediaQuery } from "./hooks/useMotion";
import { useSessionTelemetry } from "./hooks/useSessionTelemetry";
import { getCityStatusLine, playGentleChime } from "./utils/advisor";
import { formatTime, getEventInfo } from "./utils/levels";

const HistoryChart = lazy(() => import("./components/HistoryChart"));

const FILTERS = {
  all: ["All districts", () => true],
  events: ["Active events", (d) => Boolean(d.activeEvent)],
  power_off: ["Power off", (d) => !d.powerOn],
  high: ["Any high level", (d) => Math.max(d.traffic, d.power, d.pollution) >= 70],
};
const SORTS = {
  default: ["Sort by map order", null],
  traffic: ["Most traffic first", (a, b) => b.traffic - a.traffic],
  power: ["Least power first", (a, b) => a.power - b.power],
  pollution: ["Most pollution first", (a, b) => b.pollution - a.pollution],
};
const TABS = [
  ["city", "City", MapIcon],
  ["log", "Log", List],
  ["history", "History", ChartLine],
];

/**
 * Keeps a list of every event since the page opened. Raises a toast as well when the
 * live alerts are off screen, so one event is never announced twice.
 */
function useAlertHistory(districts, soundEnabled, showToast) {
  const [history, setHistory] = useState([]);
  const active = useRef(new Map());

  useEffect(() => {
    if (!districts) return;
    const now = new Map();
    const added = [];
    for (const d of districts) {
      if (!d.activeEvent) continue;
      const info = getEventInfo(d.activeEvent.type);
      const key = `${d.id}:${d.activeEvent.id}:${d.activeEvent.startedAt}`;
      const entry = { uid: key, districtId: d.id, level: info.level, title: `${info.label} in ${d.name}`, timestamp: d.activeEvent.startedAt };
      now.set(key, entry);
      if (active.current.has(key)) continue;
      added.push(entry);
      if (showToast) toast.warning(entry.title, { description: info.fix });
      if (soundEnabled) playGentleChime("alert");
    }
    for (const [key, entry] of active.current) {
      if (!now.has(key)) added.push({ ...entry, uid: `${key}:cleared`, level: "low", title: `${entry.title} cleared`, timestamp: Date.now() });
    }
    active.current = now;
    // The server is the external system here: a new reading is what raises an alert.
    // oxlint-disable-next-line react/set-state-in-effect
    if (added.length) setHistory((prev) => [...added, ...prev].slice(0, 60));
  }, [districts, soundEnabled, showToast]);

  return [history, () => setHistory([])];
}

export default function App() {
  const { telemetry, recordCityReading } = useSessionTelemetry();
  const { city, isInitialLoading, isWakingUp, isConnectionLost, lastUpdated, refreshNow } = useCityPolling(recordCityReading);
  const { events, refreshEventsNow } = useEventsLog();
  const { history } = useCityHistory(100);
  const { prefs, updatePref } = useLocalPrefs();
  const isWide = useMediaQuery("(min-width: 1080px)");

  const [pending, setPending] = useState({});
  const [highlights, setHighlights] = useState({});
  const [actionCue, setActionCue] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [replayTime, setReplayTime] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [isTour, setIsTour] = useState(false);
  const [overlay, setOverlay] = useState(null); // "search" | "alerts" | "help"
  const [tab, setTab] = useState("city");
  const timers = useRef({});
  const inFlight = useRef(new Set());

  const districts = useMemo(() => city?.districts ?? [], [city]);
  const [alertHistory, clearAlertHistory] = useAlertHistory(city?.districts, prefs.soundEnabled, !isWide || Boolean(selectedId));
  const selected = districts.find((d) => d.id === selectedId) || null;
  const activeCount = districts.filter((d) => d.activeEvent).length;

  // Replay follows a moment in time, so the marker stays put while new readings arrive.
  const replayIndex = useMemo(() => {
    if (replayTime === null) return null;
    const i = history.findIndex((h) => h.timestamp >= replayTime);
    return i < 0 ? null : i;
  }, [history, replayTime]);
  const past = replayIndex !== null ? history[replayIndex] : null;
  const actionsDisabled = isInitialLoading || isConnectionLost || Boolean(past);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.isEvening ? "dusk" : "day";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", prefs.isEvening ? "#1b2b4a" : "#dce8f0");
  }, [prefs.isEvening]);

  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  const runAction = useCallback(
    async (id, action) => {
      if (actionsDisabled || inFlight.current.has(id)) return;
      inFlight.current.add(id);
      setPending((p) => ({ ...p, [id]: action }));
      try {
        const result = await postDistrictAction(id, action);
        toast.success(result.message || "Done");
        if (prefs.soundEnabled) playGentleChime("success");
        setActionCue({ id: Date.now(), districtId: id, action });
        clearTimeout(timers.current[id]);
        setHighlights((h) => ({ ...h, [id]: action }));
        timers.current[id] = setTimeout(() => setHighlights((h) => ({ ...h, [id]: undefined })), 1600);
        refreshNow();
        refreshEventsNow();
      } catch (err) {
        toast.error(err.status ? err.message : "The server didn’t answer. Try again in a moment.");
      } finally {
        inFlight.current.delete(id);
        setPending((p) => ({ ...p, [id]: undefined }));
      }
    },
    [actionsDisabled, prefs.soundEnabled, refreshNow, refreshEventsNow]
  );

  const focusDistrict = useCallback((id) => {
    setSelectedId(id);
    setTab("city");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }, []);

  const resetView = useCallback(() => {
    setSelectedId(null);
    setIsTour(false);
    setResetSignal((n) => n + 1);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "k") {
        e.preventDefault();
        setOverlay((o) => (o === "search" ? null : "search"));
        return;
      }
      if (overlay || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(input|select|textarea)$/i.test(e.target.tagName)) return;
      if (k === "escape") {
        if (isTour) setIsTour(false);
        else setSelectedId(null);
      } else if (/^[1-4]$/.test(k)) focusDistrict(DISTRICT_IDS[Number(k) - 1]);
      else if (k === "r") resetView();
      else if (selected) {
        if (k === "b") runAction(selected.id, "add_bus");
        else if (k === "t") runAction(selected.id, "plant_trees");
        else if (k === "p") runAction(selected.id, "toggle_power");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay, isTour, selected, focusDistrict, resetView, runAction]);

  // The camera needs to know how much of the stage the panels cover.
  const dockRef = useRef(null);
  const [dockHeight, setDockHeight] = useState(250);
  useLayoutEffect(() => {
    if (!dockRef.current) return undefined;
    const ro = new ResizeObserver(([entry]) => setDockHeight(Math.round(entry.borderBoxSize[0].blockSize)));
    ro.observe(dockRef.current);
    return () => ro.disconnect();
  }, []);
  const hasInspector = Boolean(selected);
  const insets = useMemo(
    () => (isWide ? { top: 40, right: hasInspector ? 380 : activeCount ? 230 : 40, bottom: dockHeight + 30, left: hasInspector ? 250 : 190 } : { top: 60, right: 0, bottom: 56, left: 0 }),
    [isWide, hasInspector, activeCount, dockHeight]
  );

  const visible = useMemo(() => {
    const list = districts.filter(FILTERS[prefs.filter]?.[1] ?? FILTERS.all[1]);
    const by = SORTS[prefs.sortBy]?.[1];
    return by ? [...list].sort(by) : list;
  }, [districts, prefs.filter, prefs.sortBy]);

  const status = getCityStatusLine(districts);

  return (
    <div className="app" data-tab={tab} data-tour={isTour || undefined} data-focus={(isWide && Boolean(selected)) || undefined}>
      <Toaster position={isWide ? "top-center" : "bottom-center"} mobileOffset={{ bottom: 76 }} visibleToasts={3} duration={3500} theme={prefs.isEvening ? "dark" : "light"} richColors />

      {isConnectionLost && (
        <div className="banner" role="alert">
          <WifiOff size={18} aria-hidden="true" />
          <strong>Connection lost</strong>
          <span>Showing the city as it was at {formatTime(lastUpdated)}. Trying again every 2 seconds.</span>
        </div>
      )}

      <main>
        <div className="first-screen" style={{ "--dock": `${dockHeight}px` }}>
          <Stage
            districts={districts}
            happiness={city?.summary?.happiness}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={setSelectedId}
            onHover={setHoveredId}
            actionCue={actionCue}
            stale={isConnectionLost}
            viewMode={prefs.viewMode}
            onViewMode={(v) => updatePref("viewMode", v)}
            isEvening={prefs.isEvening}
            detailMode={prefs.detailMode}
            onDetailMode={(v) => updatePref("detailMode", v)}
            isTour={isTour}
            onToggleTour={() => setIsTour((v) => !v)}
            resetSignal={resetSignal}
            onReset={resetView}
            insets={insets}
          >
            <header className="masthead">
              <h1>CityPulse</h1>
              <p>{isInitialLoading ? "Connecting" : status.text}</p>
            </header>
            <Toolbar
              isEvening={prefs.isEvening}
              onToggleEvening={() => updatePref("isEvening", !prefs.isEvening)}
              soundEnabled={prefs.soundEnabled}
              onToggleSound={() => updatePref("soundEnabled", !prefs.soundEnabled)}
              activeCount={activeCount}
              onOpenAlerts={() => setOverlay("alerts")}
              onOpenSearch={() => setOverlay("search")}
              onOpenHelp={() => setOverlay("help")}
            />
            {isInitialLoading && (
              <div className="loading" role="status">
                <span className="loading-bar" />
                <p>{isWakingUp ? "Still waiting for the server. A free server can take up to a minute to wake." : "Reading the city"}</p>
              </div>
            )}
          </Stage>

          {!isInitialLoading && <Happiness summary={city.summary} history={history} past={past} onBackToLive={() => setReplayTime(null)} />}

          <div className="side">
            {selected ? (
              <Inspector
                key={selected.id}
                district={selected}
                districts={districts}
                stats={telemetry[selected.id]}
                events={events}
                pending={pending[selected.id]}
                disabled={actionsDisabled}
                onAction={runAction}
                onSelect={setSelectedId}
              />
            ) : (
              <AlertStack districts={districts} pendingActions={pending} disabled={actionsDisabled} onAction={runAction} onFocus={focusDistrict} onShowAll={() => setOverlay("alerts")} />
            )}
          </div>

          <section className="dock" ref={dockRef} aria-label="Districts">
            <div className="dock-filters">
              <select value={prefs.filter} onChange={(e) => updatePref("filter", e.target.value)} aria-label="Show">
                {Object.entries(FILTERS).map(([k, [label]]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <select value={prefs.sortBy} onChange={(e) => updatePref("sortBy", e.target.value)} aria-label="Sort">
                {Object.entries(SORTS).map(([k, [label]]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="cards">
              {isInitialLoading
                ? DISTRICT_IDS.map((id) => <div key={id} className="card card-skeleton" aria-hidden="true" />)
                : visible.map((d) => (
                    <DistrictCard
                      key={d.id}
                      district={d}
                      highlight={highlights[d.id]}
                      isSelected={selectedId === d.id}
                      disabled={actionsDisabled}
                      pending={pending[d.id]}
                      onAction={runAction}
                      onSelect={setSelectedId}
                      onHover={setHoveredId}
                    />
                  ))}
              {!isInitialLoading && visible.length === 0 && (
                <p className="card empty">
                  No district matches “{FILTERS[prefs.filter]?.[0]}” right now.{" "}
                  <button type="button" className="link" onClick={() => updatePref("filter", "all")}>
                    Show all districts
                  </button>
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="below">
          <EventLog events={events} districts={districts} onFocus={focusDistrict} />
          <SectionErrorBoundary title="The history chart didn’t load">
            <Suspense fallback={<section className="panel chart" aria-hidden="true" />}>
              {(isWide || tab === "history") && <HistoryChart history={history} replayIndex={replayIndex} onReplay={(i) => setReplayTime(i === null ? null : history[i].timestamp)} />}
            </Suspense>
          </SectionErrorBoundary>
          <Compare districts={districts} onFocus={focusDistrict} />
          <MayorChallenge happiness={city?.summary?.happiness ?? 0} paused={actionsDisabled} />
        </div>
      </main>

      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? "page" : undefined}
            onClick={() => {
              setTab(id);
              setSelectedId(null);
              window.scrollTo(0, 0);
            }}
          >
            <Icon size={19} aria-hidden="true" />
            {label}
            {id === "city" && activeCount > 0 && <span className="tool-count">{activeCount}</span>}
          </button>
        ))}
      </nav>

      {overlay === "search" && (
        <CommandPalette
          districts={districts}
          onClose={() => setOverlay(null)}
          onSelect={focusDistrict}
          onAction={runAction}
          onViewMode={(v) => updatePref("viewMode", v)}
          actionsDisabled={actionsDisabled}
        />
      )}
      {overlay === "alerts" && <AlertDrawer history={alertHistory} onClose={() => setOverlay(null)} onFocus={focusDistrict} onClear={clearAlertHistory} />}
      {overlay === "help" && <Help onClose={() => setOverlay(null)} />}
    </div>
  );
}
