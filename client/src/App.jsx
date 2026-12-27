import { MotionConfig, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { postDistrictAction } from "./api/cityApi";
import { CityMap } from "./components/CityMap";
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

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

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
  // Map districtId -> actionType for 1.5s highlight + map cue
  const [highlightedActions, setHighlightedActions] = useState({});
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [selectedDistrictId, setSelectedDistrictId] = useState(null);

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
            d.activeEvent.type === "TRAFFIC_JAM" ? "Traffic Jam" : "Power Outage";
          toast.warning(`${label} in ${d.name}`, {
            description:
              d.activeEvent.type === "TRAFFIC_JAM"
                ? "Use Add Bus to clear the jam."
                : "Use Restore Power to bring the grid back.",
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

  const handleDistrictAction = useCallback(
    async (districtId, action) => {
      setPendingActions((prev) => ({ ...prev, [districtId]: action }));
      try {
        const result = await postDistrictAction(districtId, action);
        toast.success(result.message || "Action completed");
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
    [refreshEventsNow, refreshNow, triggerHighlight]
  );

  const visibleDistricts = useMemo(() => {
    const list = city?.districts ? [...city.districts] : [];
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
  }, [city?.districts, filter, sortBy]);

  const selectedDistrict = useMemo(
    () => city?.districts?.find((d) => d.id === selectedDistrictId) || null,
    [city?.districts, selectedDistrictId]
  );

  const activeEventsCount =
    city?.districts?.filter((d) => Boolean(d.activeEvent)).length || 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#070B1A] text-slate-100 relative overflow-x-hidden">
        {/* Ambient aurora backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          <div className="aurora-blob absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-violet-600/20 blur-[130px]" />
          <div className="aurora-blob-delayed absolute top-1/3 -right-28 w-[520px] h-[520px] rounded-full bg-cyan-500/15 blur-[140px]" />
        </div>

        <Toaster
          position="top-right"
          theme="dark"
          richColors
          closeButton
          toastOptions={{
            className: "!bg-slate-900/95 !border-slate-700/80 !text-slate-100",
          }}
        />

        <main className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 py-5 space-y-5">
          <Header
            isConnectionLost={isConnectionLost}
            isInitialLoading={isInitialLoading}
            lastUpdated={lastUpdated}
            activeEventsCount={activeEventsCount}
          />

          <ConnectionBanner visible={isConnectionLost} />

          {isInitialLoading ? (
            <LoadingSkeleton isWakingUp={isWakingUp} />
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-5"
            >
              {/* Top row: Summary + Isometric Map + Event Log */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <motion.div variants={itemVariants} className="lg:col-span-4 flex flex-col gap-5">
                  <CitySummary summary={city?.summary} districts={city?.districts} />
                  <HistoryChart history={history} />
                </motion.div>

                <motion.div variants={itemVariants} className="lg:col-span-5 flex flex-col">
                  <CityMap
                    districts={city?.districts}
                    highlightedActions={highlightedActions}
                    selectedDistrictId={selectedDistrictId}
                    onSelectDistrict={setSelectedDistrictId}
                  />
                </motion.div>

                <motion.div variants={itemVariants} className="lg:col-span-3 flex flex-col">
                  <EventLog events={events} />
                </motion.div>
              </div>

              {/* Filter & Sort Controls */}
              <motion.div variants={itemVariants}>
                <DistrictControls
                  filter={filter}
                  onFilterChange={setFilter}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  visibleCount={visibleDistricts.length}
                  totalCount={city?.districts?.length || 0}
                />
              </motion.div>

              {/* 4 District Cards */}
              {visibleDistricts.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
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
                      pendingAction={pendingActions[district.id]}
                      onAction={handleDistrictAction}
                      onSelect={setSelectedDistrictId}
                    />
                  ))}
                </section>
              )}
            </motion.div>
          )}
        </main>

        <DistrictDetailModal
          district={selectedDistrict}
          events={events}
          isConnectionLost={isConnectionLost}
          pendingAction={selectedDistrict ? pendingActions[selectedDistrict.id] : null}
          onAction={handleDistrictAction}
          onClose={() => setSelectedDistrictId(null)}
        />
      </div>
    </MotionConfig>
  );
}
