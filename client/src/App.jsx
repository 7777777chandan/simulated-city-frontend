import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { postDistrictAction } from "./api/cityApi";
import { City3DWrapper } from "./components/City3DWrapper";
import { CitySummary } from "./components/CitySummary";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { DistrictCard } from "./components/DistrictCard";
import { DistrictControls } from "./components/DistrictControls";
import { DistrictDetailModal } from "./components/DistrictDetailModal";
import { EventLog } from "./components/EventLog";
import { Header } from "./components/Header";
import { HistoryChart } from "./components/HistoryChart";
import { LoadingSkeleton } from "./components/LoadingSkeleton";
import { useCityHistory } from "./hooks/useCityHistory";
import { useCityPolling } from "./hooks/useCityPolling";
import { useEventsLog } from "./hooks/useEventsLog";

export default function App() {
  const {
    city,
    isInitialLoading,
    isWakingUp,
    isConnectionLost,
    lastUpdated,
    refreshNow,
  } = useCityPolling();
  const { events, refreshEventsNow } = useEventsLog();
  const { history } = useCityHistory(100);

  const [pendingActions, setPendingActions] = useState({});
  const [highlightedActions, setHighlightedActions] = useState({});
  const [actionCue, setActionCue] = useState(null);
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [selectedDistrictId, setSelectedDistrictId] = useState(null);
  const [replayIndex, setReplayIndex] = useState(null);

  const seenEventsRef = useRef(new Set());
  const highlightTimersRef = useRef({});

  useEffect(() => {
    if (!city?.districts) return;

    const currentEventKeys = new Set();
    for (const d of city.districts) {
      if (d.activeEvent) {
        const eventKey = `${d.id}:${d.activeEvent.id}:${d.activeEvent.startedAt}`;
        currentEventKeys.add(eventKey);

        if (!seenEventsRef.current.has(eventKey)) {
          seenEventsRef.current.add(eventKey);
          const label =
            d.activeEvent.type === "TRAFFIC_JAM" ? "Traffic jam" : "Power outage";
          toast.warning(`${label} in ${d.name}`, {
            description:
              d.activeEvent.type === "TRAFFIC_JAM"
                ? "Add a bus route to clear the jam."
                : "Turn on power to restore the district.",
          });
        }
      }
    }

    for (const key of seenEventsRef.current) {
      if (!currentEventKeys.has(key)) {
        seenEventsRef.current.delete(key);
      }
    }
  }, [city]);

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
      if (isReplaying) return;
      setPendingActions((prev) => ({ ...prev, [districtId]: action }));
      try {
        const result = await postDistrictAction(districtId, action);
        toast.success(result.message || "Action completed");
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
    [isReplaying, refreshEventsNow, refreshNow, triggerHighlight]
  );

  const handleFocusDistrict = useCallback((districtId) => {
    setSelectedDistrictId(districtId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const districts = city?.districts;
  const visibleDistricts = useMemo(() => {
    const list = districts ? [...districts] : [];
    const filtered = list.filter((d) => {
      if (filter === "events") return Boolean(d.activeEvent);
      if (filter === "power_off") return !d.powerOn;
      if (filter === "high_stress") {
        return d.traffic >= 70 || d.power >= 70 || d.pollution >= 70;
      }
      return true;
    });

    if (sortBy === "traffic") filtered.sort((a, b) => b.traffic - a.traffic);
    if (sortBy === "pollution") filtered.sort((a, b) => b.pollution - a.pollution);
    if (sortBy === "power") filtered.sort((a, b) => a.power - b.power);

    return filtered;
  }, [districts, filter, sortBy]);

  const selectedDistrict = useMemo(
    () => districts?.find((d) => d.id === selectedDistrictId) || null,
    [districts, selectedDistrictId]
  );

  const activeAlertDistricts = districts?.filter((d) => Boolean(d.activeEvent)) || [];
  const activeEventsCount = activeAlertDistricts.length;
  const firstAlertDistrictId = activeAlertDistricts[0]?.id || null;

  return (
    <div className="min-h-screen bg-[#EEF2F6] text-[#0F172A] overflow-x-hidden">
      <Toaster position="top-right" theme="light" richColors closeButton />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        <Header
          isConnectionLost={isConnectionLost}
          isInitialLoading={isInitialLoading}
          lastUpdated={lastUpdated}
          activeEventsCount={activeEventsCount}
          firstAlertDistrictId={firstAlertDistrictId}
          onFocusDistrict={handleFocusDistrict}
          isReplaying={isReplaying}
          onBackToLive={() => setReplayIndex(null)}
        />

        <ConnectionBanner visible={isConnectionLost} />

        {isInitialLoading ? (
          <LoadingSkeleton isWakingUp={isWakingUp} />
        ) : (
          <div className="space-y-5">
            {/* Hero 3D city taking most of the first screen */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-8 flex flex-col">
                <City3DWrapper
                  districts={districts}
                  highlightedActions={highlightedActions}
                  selectedDistrictId={selectedDistrictId}
                  onSelectDistrict={setSelectedDistrictId}
                  actionCue={actionCue}
                  isReplaying={isReplaying}
                />
              </div>

              <div className="lg:col-span-4 flex flex-col gap-5">
                <CitySummary
                  summary={city?.summary}
                  districts={districts}
                  replayedPoint={replayedReading}
                  onBackToLive={() => setReplayIndex(null)}
                />
                <EventLog events={events} onFocusDistrict={handleFocusDistrict} />
              </div>
            </div>

            {/* Filter & Sort Controls */}
            <DistrictControls
              filter={filter}
              onFilterChange={setFilter}
              sortBy={sortBy}
              onSortChange={setSortBy}
              visibleCount={visibleDistricts.length}
              totalCount={districts?.length || 0}
            />

            {/* 4 District Cards (keyboard & screen reader route) */}
            {visibleDistricts.length === 0 ? (
              <div className="panel p-8 text-center text-sm text-[#475569]">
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
                    isHighlighted={Boolean(highlightedActions[district.id])}
                    isConnectionLost={isConnectionLost}
                    isReplaying={isReplaying}
                    pendingAction={pendingActions[district.id]}
                    onAction={handleDistrictAction}
                    onSelect={handleFocusDistrict}
                  />
                ))}
              </section>
            )}

            {/* History Chart + Past Replay Slider */}
            <HistoryChart
              history={history}
              replayIndex={replayIndex}
              onSelectReplayIndex={setReplayIndex}
              onBackToLive={() => setReplayIndex(null)}
            />
          </div>
        )}
      </main>

      <DistrictDetailModal
        district={selectedDistrict}
        events={events}
        isConnectionLost={isConnectionLost}
        isReplaying={isReplaying}
        pendingAction={selectedDistrict ? pendingActions[selectedDistrict.id] : null}
        onAction={handleDistrictAction}
        onClose={() => setSelectedDistrictId(null)}
      />
    </div>
  );
}
