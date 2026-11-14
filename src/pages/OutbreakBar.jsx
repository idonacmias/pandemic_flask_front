import { useState } from "react";
import "../styles/OutbreakBar.css";

const OUTBREAK_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export default function OutbreakBar() {
  const [outbreaks, setOutbreaks] = useState(0); // TODO: server drives this

  return (
    <div className="outbreak-tracker">
      {OUTBREAK_STEPS.map((step) => {
        const isActive = outbreaks === step;
        const isPassed = outbreaks > step;
        const isDeath  = step === 8;
        const isEven   = step % 2 === 0;
        return (
          <div
            key={step}
            className={`outbreak-step ${isEven ? "step-left" : "step-right"} ${isActive ? "step-active" : ""} ${isPassed ? "step-passed" : ""}`}
            onClick={() => setOutbreaks(step)} // TODO: remove, server drives this
          >
            <span className="outbreak-symbol">{isDeath ? "💀" : "☣"}</span>
            <span className="outbreak-number">{step}</span>
          </div>
        );
      })}
    </div>
  );
}