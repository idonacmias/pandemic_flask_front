import "../styles/Rectangle.css";
import { Colors } from "./Colors.jsx"; 

export default function Rectangle({
  x = 50,
  y = 50,
  width = 150,
  height = 200,
  color = "White",
  className = "",
  disease,
}) {
  return (
      <div
        className={`rectangle ${className}`}
        data-disease={disease}
        style={{
          "--c": Colors[color],
          left: `${x}%`,
          top: `${y}%`,
          width: width,
          height: height,
          background: `${Colors[color]}`,
        }}
      />
  );
}