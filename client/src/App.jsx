import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { postDistrictAction } from "./api/cityApi";
import { AlertsAndAdvisorPanel } from "./components/AlertsAndAdvisorPanel";
import { City3DWrapper } from "./components/City3DWrapper";
import { CommandPalette } from "./components/CommandPalette";
import { CompareDistricts } from "./components/CompareDistricts";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { DistrictCard } from "./components/DistrictCard";
import { DistrictControls } from "./components/DistrictControls";
import { EventLog } from "./components/EventLog";
import { Header } from "./components/Header";
import { HelpGuideModal } from "./components/HelpGuideModal";
import { LoadingSkeleton } from "./components/LoadingSkeleton";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { NotificationDrawer } from "./components/NotificationDrawer";
import { SectionErrorBoundary } from "./components/SectionErrorBoundary";
import { SelectedDistrictPanel } from "./components/SelectedDistrictPanel";
import { SummaryStrip } from "./components/SummaryStrip";
import { useCityHistory } from "./hooks/useCityHistory";
import { useCityPolling } from "./hooks/useCityPolling";
import { useEventsLog } from "./hooks/useEventsLog";
import { useLocalPrefs } from "./hooks/useLocalPrefs";
import { useSessionTelemetry } from "./hooks/useSessionTelemetry";
import { playGentleChime } from "./utils/advisor";

const LazyHistoryChart = lazy(() => import("./components/HistoryChart"));

const DISTRICT_ORDER = ["residential", "commercial", "industrial", "green"];

export default function App() {
  const { telemetry, recordCityReading } = useSessionTelemetry();
  const {
    city,
    isInitialLoading,
    isWakingUp,
    isConnectionLost,
    lastUpdated,
    responseTimeMs,
    refreshNow,
  } = useCityPolling(recordCityReading);
  const { events, refreshEventsNow } = useEventsLog();
  const { history } = useCityHistory(100);
  const { prefs, updatePref, resetLayout } = useLocalPrefs();

  const [pendingActions, setPendingActions] = useState({});
  const [highlightedActions, setHighlightedActions] = useState({});
  const [actionCue, setActionCue] = useState(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState(null);
  const [replayIndex, setReplayIndex] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [isPresentation, setIsPresentation] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [alertsHistory, setAlertsHistory] = useState([]);
  const [mobileTab, setMobileTab] = useState("city");

  const seenEventsRef = useRef(new Set());
  const activeSnapshotRef = useRef({});
  const highlightTimersRef = useRef({});

  // Track active and resolved alerts for toasts + NotificationDrawer
  useEffect(() => {
    if (!city?.districts) return;

    const currentEventKeys = new Set();
    const nextSnapshot = {};

    for (const d of city.districts) {
      if (d.activeEvent) {
        const eventKey = `${d.id}:${d.activeEvent.id}:${d.activeEvent.startedAt}`;
        currentEventKeys.add(eventKey);
        nextSnapshot[eventKey] = {
          districtId: d.id,
          districtName: d.name,
          type: d.activeEvent.type,
        };

        if (!seenEventsRef.current.has(eventKey)) {
          seenEventsRef.current.add(eventKey);
          const label =
            d.activeEvent.type === "TRAFFIC_JAM" ? "Traffic jam" : "Power outage";
          const desc =
            d.activeEvent.type === "TRAFFIC_JAM"
              ? "Add a bus route to clear the jam."
              : "Turn on power to restore the district.";

          toast.warning(`${label} in ${d.name}`, { description: desc });
          if (prefs.soundEnabled) playGentleChime("alert");

          setAlertsHistory((prev) =>
            [
              {
                uid: `new-${eventKey}`,
                status: "active",
                type: d.activeEvent.type,
                title: `${label} in ${d.name}`,
                description: desc,
                districtId: d.id,
                districtName: d.name,
                timestamp: d.activeEvent.startedAt || Date.now(),
              },
              ...prev,
            ].slice(0, 60)
          );
        }
      }
    }

    for (const key of seenEventsRef.current) {
      if (!currentEventKeys.has(key)) {
        const info = activeSnapshotRef.current[key];
        seenEventsRef.current.delete(key);
        if (info) {
          setAlertsHistory((prev) =>
            [
              {
                uid: `res-${key}-${Date.now()}`,
                status: "resolved",
                type: info.type,
                title: `Resolved in ${info.districtName}`,
                description:
                  info.type === "TRAFFIC_JAM" ? "Traffic jam cleared" : "Power restored",
                districtId: info.districtId,
                districtName: info.districtName,
                timestamp: Date.now(),
              },
              ...prev,
            ].slice(0, 60)
          );
        }
      }
    }

    activeSnapshotRef.current = nextSnapshot;
  }, [city, prefs.soundEnabled]);

  useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const triggerHighlight = useCallback((districtId, actionType) => {
    clearTimeout(highlightTimersRef.current[districtId]);
    setHighlightedActions((prev) => ({ ...prev, [districtId]: actionType }));
    highlightTimersRef.current[districtId] = setTimeout(() => {
      setHighlightedActions((prev) => {
        const next = { ...prev };
        delete next[districtId];
        return next;
      });
    }, 1500);
  }, []);

  const isReplaying = replayIndex !== null && Boolean(history[replayIndex]);
  const replayedReading = isReplaying ? history[replayIndex] : null;

  const handleDistrictAction = useCallback(
    async (districtId, action) => {
      if (isReplaying || isConnectionLost) return;
      setPendingActions((prev) => ({ ...prev, [districtId]: action }));
      try {
        const result = await postDistrictAction(districtId, action);
        toast.success(result.message || "Action completed");
        if (prefs.soundEnabled) playGentleChime("success");
        setActionCue({ id: Date.now(), districtId, action });
        triggerHighlight(districtId, action);
        refreshNow();
        refreshEventsNow();
      } catch (err) {
        toast.error(err.message || "Action failed");
      } finally {
        setPendingActions((prev) => {
          const next = { ...prev };
          delete next[districtId];
          return next;
        });
      }
    },
    [isReplaying, isConnectionLost, prefs.soundEnabled, refreshEventsNow, refreshNow, triggerHighlight]
  );

  const handleFocusDistrict = useCallback((districtId) => {
    setSelectedDistrictId(districtId);
    setMobileTab("city");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedDistrictId(null);
    setIsPresentation(false);
    setResetSignal((n) => n + 1);
  }, []);

  // Global keyboard shortcuts: Ctrl+K, 1-4, B, T, P, R, Esc
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "select" || tag === "textarea") return;

      if (e.key === "Escape") {
        if (isPresentation) setIsPresentation(false);
        else if (selectedDistrictId) setSelectedDistrictId(null);
        return;
      }

      if (e.key === "1") setSelectedDistrictId(DISTRICT_ORDER[0]);
      else if (e.key === "2") setSelectedDistrictId(DISTRICT_ORDER[1]);
      else if (e.key === "3") setSelectedDistrictId(DISTRICT_ORDER[2]);
      else if (e.key === "4") setSelectedDistrictId(DISTRICT_ORDER[3]);
      else if (e.key.toLowerCase() === "r") handleResetView();
      else if (selectedDistrictId && !isReplaying && !isConnectionLost) {
        const k = e.key.toLowerCase();
        if (k === "b") handleDistrictAction(selectedDistrictId, "add_bus");
        else if (k === "t") handleDistrictAction(selectedDistrictId, "plant_trees");
        else if (k === "p") handleDistrictAction(selectedDistrictId, "toggle_power");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectedDistrictId,
    isPresentation,
    isReplaying,
    isConnectionLost,
    handleDistrictAction,
    handleResetView,
  ]);

  const districts = city?.districts;
  const visibleDistricts = useMemo(() => {
    const list = districts ? [...districts] : [];
    const filtered = list.filter((d) => {
      if (prefs.filter === "events") return Boolean(d.activeEvent);
      if (prefs.filter === "power_off") return !d.powerOn;
      if (prefs.filter === "high_stress") {
        return d.traffic >= 70 || d.power >= 70 || d.pollution >= 70;
      }
      return true;
    });

    if (prefs.sortBy === "traffic") filtered.sort((a, b) => b.traffic - a.traffic);
    if (prefs.sortBy === "pollution") filtered.sort((a, b) => b.pollution - a.pollution);
    if (prefs.sortBy === "power") filtered.sort((a, b) => a.power - b.power);

    return filtered;
  }, [districts, prefs.filter, prefs.sortBy]);

  const selectedDistrict = useMemo(
    () => districts?.find((d) => d.id === selectedDistrictId) || null,
    [districts, selectedDistrictId]
  );

  const activeAlertDistricts = districts?.filter((d) => Boolean(d.activeEvent)) || [];
  const activeEventsCount = activeAlertDistricts.length;
  const firstAlertDistrictId = activeAlertDistricts[0]?.id || null;

  const isCompact = prefs.spacing === "compact";
  const rightWidth = prefs.rightPanelWidth || "normal";

  const mapColClass = isPresentation
    ? "lg:col-span-12"
    : rightWidth === "collapsed"
    ? "lg:col-span-11"
    : rightWidth === "wide"
    ? "lg:col-span-7"
    : "lg:col-span-8";

  const inspectorColClass =
    rightWidth === "collapsed"
      ? "lg:col-span-1"
      : rightWidth === "wide"
      ? "lg:col-span-5"
      : "lg:col-span-4";

  return (
    <div
      className={[
        "min-h-screen overflow-x-hidden pb-16 md:pb-6 transition-colors duration-200",
        prefs.isEvening ? "bg-[#CFD9E6] text-[#0F172A]" : "bg-[#EEF2F6] text-[#0F172A]",
      ].join(" ")}
    >
      {/* Keep toasts cleanly stacked and never covering controls or MobileBottomNav */}
      <Toaster
        position="bottom-right"
        offset={20}
        mobileOffset={{ bottom: 64, right: 12, left: 12 }}
        visibleToasts={2}
        duration={3000}
        theme="light"
        richColors
        closeButton
      />

      <main
        className={[
          "max-w-[1440px] mx-auto px-3 sm:px-5 py-3 sm:py-4",
          isCompact ? "space-y-3" : "space-y-4",
        ].join(" ")}
      >
        {!isPresentation && (
          <Header
            districts={districts}
            isConnectionLost={isConnectionLost}
            isInitialLoading={isInitialLoading}
            lastUpdated={lastUpdated}
            responseTimeMs={responseTimeMs}
            activeEventsCount={activeEventsCount}
            firstAlertDistrictId={firstAlertDistrictId}
            onFocusDistrict={handleFocusDistrict}
            isReplaying={isReplaying}
            onBackToLive={() => setReplayIndex(null)}
            isEvening={prefs.isEvening}
            onToggleEvening={() => updatePref("isEvening", !prefs.isEvening)}
            spacing={prefs.spacing}
            onToggleSpacing={() =>
              updatePref("spacing", isCompact ? "comfortable" : "compact")
            }
            soundEnabled={prefs.soundEnabled}
            onToggleSound={() => updatePref("soundEnabled", !prefs.soundEnabled)}
            alertHistoryCount={alertsHistory.length}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenHelp={() => setHelpOpen(true)}
            onResetLayout={() => {
              resetLayout();
              handleResetView();
            }}
          />
        )}

        <ConnectionBanner visible={isConnectionLost} />

        {/* Optional skippable first-visit quick guide */}
        {!prefs.hasSeenGuide && !isPresentation && (
          <div className="panel bg-[#EFF6FF] border-[#BFDBFE] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E3A8A]">
            <p>
              <strong>Welcome to CityPulse:</strong> Click any 3D district to inspect it, press{" "}
              <strong>Ctrl+K</strong> for quick commands, or open <strong>?</strong> for keyboard shortcuts.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="font-semibold underline cursor-pointer"
              >
                Open guide
              </button>
              <button
                type="button"
                onClick={() => updatePref("hasSeenGuide", true)}
                className="control-radius px-2.5 py-1 bg-white border border-[#BFDBFE] font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {isInitialLoading ? (
          <LoadingSkeleton isWakingUp={isWakingUp} />
        ) : (
          <div className={`flex flex-col ${isCompact ? "gap-3" : "gap-4"}`}>
            {/* Top Happiness & Averages + District Selector Strip (2nd on phones so City is first) */}
            {!isPresentation && (
              <div className={mobileTab === "city" ? "order-2 md:order-1" : "hidden md:block md:order-1"}>
                <SectionErrorBoundary title="City summary unavailable">
                  <SummaryStrip
                    summary={city?.summary}
                    districts={districts}
                    selectedDistrictId={selectedDistrictId}
                    onSelectDistrict={setSelectedDistrictId}
                    replayedPoint={replayedReading}
                    onBackToLive={() => setReplayIndex(null)}
                  />
                </SectionErrorBoundary>
              </div>
            )}

            {/* Center Control Room: 3D City + Selected District Inspector (First on phones!) */}
            <div
              className={[
                "order-1 md:order-2 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch",
                mobileTab === "city" ? "grid" : "hidden md:grid",
              ].join(" ")}
            >
              <div className={`${mapColClass} flex flex-col`}>
                <SectionErrorBoundary title="City map unavailable">
                  <City3DWrapper
                    districts={districts}
                    highlightedActions={highlightedActions}
                    selectedDistrictId={selectedDistrictId}
                    onSelectDistrict={setSelectedDistrictId}
                    actionCue={actionCue}
                    isReplaying={isReplaying}
                    viewMode={prefs.viewMode}
                    onViewModeChange={(v) => updatePref("viewMode", v)}
                    isEvening={prefs.isEvening}
                    detailMode={prefs.detailMode}
                    onDetailModeChange={(d) => updatePref("detailMode", d)}
                    isPresentation={isPresentation}
                    onTogglePresentation={() => setIsPresentation((p) => !p)}
                    resetSignal={resetSignal}
                    onResetView={handleResetView}
                  />
                </SectionErrorBoundary>
              </div>

              {!isPresentation && (
                <div className={`${inspectorColClass} flex flex-col`}>
                  <SelectedDistrictPanel
                    district={selectedDistrict}
                    allDistricts={districts}
                    telemetry={telemetry}
                    events={events}
                    isConnectionLost={isConnectionLost}
                    isReplaying={isReplaying}
                    pendingAction={selectedDistrict ? pendingActions[selectedDistrict.id] : null}
                    onAction={handleDistrictAction}
                    onSelectDistrict={setSelectedDistrictId}
                    onClose={() => setSelectedDistrictId(null)}
                    panelWidth={rightWidth}
                    onToggleWidth={(w) => updatePref("rightPanelWidth", w)}
                  />
                </div>
              )}
            </div>

            {!isPresentation && (
              <div className={`order-3 ${isCompact ? "space-y-3" : "space-y-4"}`}>
                {/* Collapsible Event Log */}
                <div className={mobileTab === "log" ? "block" : "hidden md:block"}>
                  <EventLog
                    events={events}
                    onFocusDistrict={handleFocusDistrict}
                    collapsed={prefs.logCollapsed}
                    onToggleCollapse={() => updatePref("logCollapsed", !prefs.logCollapsed)}
                  />
                </div>

                {/* Districts Filter/Sort + 4 Accessible Cards */}
                <div className={mobileTab === "city" ? "block space-y-3" : "hidden md:block space-y-3"}>
                  <DistrictControls
                    filter={prefs.filter}
                    onFilterChange={(f) => updatePref("filter", f)}
                    sortBy={prefs.sortBy}
                    onSortChange={(s) => updatePref("sortBy", s)}
                    visibleCount={visibleDistricts.length}
                    totalCount={districts?.length || 0}
                  />

                  {visibleDistricts.length === 0 ? (
                    <div className="panel p-6 text-center text-sm text-[#475569]">
                      No districts match the selected filter.
                    </div>
                  ) : (
                    <section
                      aria-label="Districts"
                      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
                    >
                      {visibleDistricts.map((district) => (
                        <DistrictCard
                          key={district.id}
                          district={district}
                          stats={telemetry[district.id]}
                          isHighlighted={Boolean(highlightedActions[district.id])}
                          isConnectionLost={isConnectionLost}
                          isReplaying={isReplaying}
                          pendingAction={pendingActions[district.id]}
                          onAction={handleDistrictAction}
                          onSelect={handleFocusDistrict}
                          compact={isCompact}
                        />
                      ))}
                    </section>
                  )}
                </div>

                {/* Active Alerts (Longest First), Advisor & Mayor Challenge */}
                <div className={mobileTab === "alerts" ? "block" : "hidden md:block"}>
                  <AlertsAndAdvisorPanel
                    districts={districts}
                    happiness={city?.summary?.happiness ?? 0}
                    onFocusDistrict={handleFocusDistrict}
                    isReplaying={isReplaying}
                  />
                </div>

                {/* Lazy-loaded History Chart + Past Replay + Side-by-Side Compare */}
                <div className={mobileTab === "history" ? "block space-y-4" : "hidden md:block space-y-4"}>
                  <SectionErrorBoundary title="History chart unavailable">
                    <Suspense
                      fallback={
                        <div className="panel p-5 h-64 flex items-center justify-center text-xs text-[#475569]">
                          Loading history chart...
                        </div>
                      }
                    >
                      <LazyHistoryChart
                        history={history}
                        replayIndex={replayIndex}
                        onSelectReplayIndex={setReplayIndex}
                        onBackToLive={() => setReplayIndex(null)}
                      />
                    </Suspense>
                  </SectionErrorBoundary>

                  <CompareDistricts
                    districts={districts}
                    onSelectDistrict={handleFocusDistrict}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {!isPresentation && (
        <MobileBottomNav
          activeTab={mobileTab}
          onSelectTab={setMobileTab}
          alertCount={activeEventsCount}
        />
      )}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        districts={districts}
        onSelectDistrict={handleFocusDistrict}
        onAction={handleDistrictAction}
        onSetViewMode={(v) => updatePref("viewMode", v)}
        actionsDisabled={isReplaying || isConnectionLost}
      />

      <NotificationDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        alertsHistory={alertsHistory}
        onFocusDistrict={handleFocusDistrict}
        onClearHistory={() => setAlertsHistory([])}
      />

      <HelpGuideModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
