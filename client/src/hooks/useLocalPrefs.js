import { useCallback, useState } from "react";

const STORAGE_KEY = "citypulse_prefs_v2";

const DEFAULT_PREFS = {
  filter: "all",
  sortBy: "default",
  viewMode: "model",
  isEvening: true,
  soundEnabled: false,
  detailMode: "auto", // "auto" | "high" | "medium" | "low"
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useLocalPrefs() {
  const [prefs, setPrefs] = useState(loadPrefs);

  const updatePref = useCallback((key, value) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Private mode or a full quota: the preference lasts for this visit only.
      }
      return next;
    });
  }, []);

  return { prefs, updatePref };
}
