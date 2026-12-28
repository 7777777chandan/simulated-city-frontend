import { useEffect, useRef, useState } from "react";

const SECONDS = 120;
const TARGET = 65;

export function MayorChallenge({ happiness, paused }) {
  const [state, setState] = useState("idle"); // idle | running | won | lost
  const [left, setLeft] = useState(SECONDS);
  const latest = useRef({ happiness, paused });
  useEffect(() => {
    latest.current = { happiness, paused };
  }, [happiness, paused]);

  useEffect(() => {
    if (state !== "running") return undefined;
    let remaining = SECONDS;
    const id = setInterval(() => {
      if (latest.current.paused) return;
      if (latest.current.happiness < TARGET) return setState("lost");
      remaining -= 1;
      setLeft(remaining);
      if (remaining <= 0) setState("won");
      return undefined;
    }, 1000);
    return () => clearInterval(id);
  }, [state]);

  const ready = happiness >= TARGET;
  const message = {
    idle: ready ? "The city is ready when you are." : `Happiness is ${happiness}. Raise it to ${TARGET} to begin.`,
    running: `Holding at ${happiness}.`,
    won: "Two minutes held. The city thanks you.",
    lost: `Happiness fell to ${happiness}. Raise it to ${TARGET} and try again.`,
  }[state];

  return (
    <section className="panel challenge" aria-label="Mayor challenge" data-state={state}>
      <div>
        <h2>Mayor challenge</h2>
        <p>Keep happiness at {TARGET} or above for two minutes.</p>
      </div>
      <div className="challenge-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${state === "idle" ? 0 : (SECONDS - left) / SECONDS})` }} />
      </div>
      <strong className="num">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </strong>
      <p role="status">{message}</p>
      <button
        type="button"
        className="button"
        disabled={state !== "running" && (!ready || paused)}
        onClick={() => {
          setLeft(SECONDS);
          setState(state === "running" ? "idle" : "running");
        }}
      >
        {state === "running" ? "Stop" : state === "idle" ? "Start" : "Try again"}
      </button>
    </section>
  );
}
