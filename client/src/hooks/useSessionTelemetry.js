import { useCallback, useState } from "react";

const MAX_DISTRICT_POINTS = 30;

/**
 * Tracks real collected session readings per district:
 * - delta since previous reading (traffic, power, pollution)
 * - session highest & lowest values seen
 * - recent series array (strictly from real polls)
 */
export function useSessionTelemetry() {
  const [telemetry, setTelemetry] = useState({});

  const recordCityReading = useCallback((cityData) => {
    if (!cityData?.districts) return;

    setTelemetry((prev) => {
      const next = { ...prev };
      for (const d of cityData.districts) {
        const cur = prev[d.id];
        const point = {
          ts: cityData.timestamp || Date.now(),
          traffic: d.traffic,
          power: d.power,
          pollution: d.pollution,
        };

        if (!cur) {
          next[d.id] = {
            deltas: { traffic: 0, power: 0, pollution: 0 },
            min: { traffic: d.traffic, power: d.power, pollution: d.pollution },
            max: { traffic: d.traffic, power: d.power, pollution: d.pollution },
            series: [point],
          };
        } else {
          const last = cur.series[cur.series.length - 1];
          if (last && last.ts === point.ts) {
            continue;
          }
          next[d.id] = {
            deltas: {
              traffic: last ? d.traffic - last.traffic : 0,
              power: last ? d.power - last.power : 0,
              pollution: last ? d.pollution - last.pollution : 0,
            },
            min: {
              traffic: Math.min(cur.min.traffic, d.traffic),
              power: Math.min(cur.min.power, d.power),
              pollution: Math.min(cur.min.pollution, d.pollution),
            },
            max: {
              traffic: Math.max(cur.max.traffic, d.traffic),
              power: Math.max(cur.max.power, d.power),
              pollution: Math.max(cur.max.pollution, d.pollution),
            },
            series: [...cur.series, point].slice(-MAX_DISTRICT_POINTS),
          };
        }
      }
      return next;
    });
  }, []);

  return { telemetry, recordCityReading };
}
