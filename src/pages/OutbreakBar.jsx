import "../styles/OutbreakBar.css";
import { t } from "../lib/i18n.js";

const OUTBREAK_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export default function OutbreakBar({ outbreaks = 0 }) {

  return (
    <div className="outbreak-tracker" role="img" aria-label={t("Outbreaks: {n} of 8 (8 loses the game)", { n: outbreaks })}>
      {OUTBREAK_STEPS.map((step) => {
        const isActive = outbreaks === step;
        const isPassed = outbreaks > step;
        const isDeath  = step === 8;
        const isEven   = step % 2 === 0;
        return (
          <div
            key={step}
            className={`outbreak-step ${isEven ? "step-left" : "step-right"} ${isActive ? "step-active" : ""} ${isPassed ? "step-passed" : ""}`}
          >
            <span className="outbreak-symbol">{isDeath ? "💀" : "☣"}</span>
            <span className="outbreak-number">{step}</span>
          </div>
        );
      })}
    </div>
  );
}