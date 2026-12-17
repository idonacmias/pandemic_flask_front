import "../styles/InfectionBar.css";
import { t } from "../lib/i18n.js";

const INFECTION_STEPS = [
  { step: 0, rate: 2 },
  { step: 1, rate: 2 },
  { step: 2, rate: 2 },
  { step: 3, rate: 3 },
  { step: 4, rate: 3 },
  { step: 5, rate: 4 },
  { step: 6, rate: 4 },
];



export default function InfectionBar({ level = 0 }) {
  const infectionLevel = level; // index into INFECTION_STEPS, driven by the server

  return (
    <div className="infection-tracker" role="img"
         aria-label={t("Infection rate {rate} (step {step} of {steps})",
                       { rate: INFECTION_STEPS[infectionLevel]?.rate ?? "?", step: infectionLevel + 1, steps: INFECTION_STEPS.length })}>
      {INFECTION_STEPS.map(({ step, rate }) => {
        const isActive = infectionLevel === step;
        const isPassed = infectionLevel > step;
        const isEven   = step % 2 === 0;
        return (
          <div
            key={step}
            className={`infection-step ${isEven ? "step-left" : "step-right"} ${isActive ? "step-active" : ""} ${isPassed ? "step-passed" : ""}`}
          >
            <span className="infection-symbol">☣</span>
            <span className="infection-number">{rate}</span>
          </div>
        );
      })}
    </div>
  );
}