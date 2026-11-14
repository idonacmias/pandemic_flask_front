import Circle from "./Circle.jsx";
import DiseaseCube from "./DiseaseCube.jsx";
import CityLabel from "./CityLabel.jsx";

export default function City({ x, y, color, name, disease, pad, diameter = 50, isResearchStation=false, onClick }) {
  const mx = pad + (x / 100) * (100 - pad * 2);
  const my = pad + (y / 100) * (100 - pad * 2);

  const renderCity = () => <Circle x={mx} y={my} color={color} diameter={diameter}/>;

  const renderReserchStation = () => {
    if (isResearchStation) return <Circle x={mx} y={my} color={"White"} diameter={4}/>;
  };

  const renderDisease = () => {
    if (!disease) return null;
    return <DiseaseCube cityX={mx} cityY={my} cityColor={color} disease={disease}/>;
  };

  const renderLabel = () => <CityLabel x={mx} y={my} diameter={diameter} name={name}/>;

  // display: "contents" -> the wrapper has no box of its own, so the children keep
  // positioning against the stage. Clicks on any child bubble up to onClick.
  return (
    <div
      onClick={onClick}
      style={{ display: "contents", cursor: onClick ? "pointer" : "default" }}
    >
      {renderCity()}
      {renderReserchStation()}
      {renderDisease()}
      {renderLabel()}
    </div>
  );
}