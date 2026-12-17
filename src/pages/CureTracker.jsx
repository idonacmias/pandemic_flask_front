import Rectangle from "./Rectangle.jsx";
import { t, tn } from "../lib/i18n.js";

const STAGE_SYMBOL = {
  0: null,
  1: "⊕",   // contained
  2: "⊘",   // eradicated
};

// drawn on top of the disease's own colour, so use the ground colour
const SYMBOL_COLOR = { Blue: "var(--bg)", Red: "var(--bg)", Yellow: "var(--bg)", Black: "var(--bg)" };

function SingleCureTracker({ color, stage, x }) {
  return (
    <div>
      <Rectangle width={80} height={80} x={x} y={88} color={color} />
      {STAGE_SYMBOL[stage] && (
        <div style={{
          position: "absolute",
          left: `${x}%`,
          top: `${88}%`,
          transform: "translate(-50%, -50%)",
          fontSize: "28px",
          color: SYMBOL_COLOR[color],
          pointerEvents: "none",
        }}>
          {STAGE_SYMBOL[stage]}
        </div>
      )}
    </div>
  );
}

const CURE_STAGE = { none: 0, cured: 1, eradicated: 2 };

export default function CureTracker({ cures = {} }) {
  const stage = (color) => CURE_STAGE[cures[color]] ?? 0;
  const said = ["Blue", "Red", "Yellow", "Black"]
    .map((c) => `${tn(c)} ${t(cures[c] === "none" || !cures[c] ? "not cured" : cures[c])}`).join(", ");
  return (
    <div className="cure-tracker" role="img" aria-label={t("Cures: {list}", { list: said })}>
      <SingleCureTracker color={"Blue"}   stage={stage("Blue")}   x={20} />
      <SingleCureTracker color={"Red"}    stage={stage("Red")}    x={30} />
      <SingleCureTracker color={"Yellow"} stage={stage("Yellow")} x={40} />
      <SingleCureTracker color={"Black"}  stage={stage("Black")}  x={50} />
    </div>
  );
}