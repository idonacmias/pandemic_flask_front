import Rectangle from "./Rectangle.jsx";

const STAGE_SYMBOL = {
  0: null,
  1: "⊕",   // contained
  2: "⊘",   // eradicated
};

const SYMBOL_COLOR = {
  Blue:   "#00cfff",
  Red:    "#ff6b6b",
  Yellow: "#ffd700",
  Black:  "#aaaaaa",
};

function IndevidualDesisTracker({ color, stage, x }) {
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
          textShadow: `0 0 8px ${SYMBOL_COLOR[color]}`,
          pointerEvents: "none",
        }}>
          {STAGE_SYMBOL[stage]}
        </div>
      )}
    </div>
  );
}

export default function DesisTracker() {
  return (
    <div>
      <IndevidualDesisTracker color={"Blue"}   stage={0} x={20} />
      <IndevidualDesisTracker color={"Red"}    stage={1} x={30} />
      <IndevidualDesisTracker color={"Yellow"} stage={2} x={40} />
      <IndevidualDesisTracker color={"Black"}  stage={0} x={50} />
    </div>
  );
}