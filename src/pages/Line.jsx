import { useRef, useEffect, useState } from "react";
import "../styles/Line.css";
import { Colors } from "./Colors.jsx"; 

export default function Line({
  x1 = 20,
  y1 = 20,
  x2 = 80,
  y2 = 80,
  color = "Pink",
  thickness = 5,
}) {
  const stageRef = useRef(null);
  const [style, setStyle] = useState({});

  useEffect(() => {
    const stage = stageRef.current?.parentElement;
    if (!stage) return;
  const calculate = () => {
    const { width, height } = stage.getBoundingClientRect();

    const px1 = (x1 / 100) * width;
    const py1 = (y1 / 100) * height;
    const px2 = (x2 / 100) * width;
    const py2 = (y2 / 100) * height;

    const dx = px2 - px1;
    const dy = py2 - py1;
    const length = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);

    setStyle({
      left: px1,
      top: py1,
      width: length,
      height: thickness,
      background: `${Colors[color]}`,
      transform: `rotate(${angle}deg) translateY(-50%)`,      
      transformOrigin: "0 50%",
    });
  };

  calculate();
  const observer = new ResizeObserver(calculate);
  observer.observe(stage);
  return () => observer.disconnect();
  }, [x1, y1, x2, y2, `${Colors[color]}`, thickness]);

  return <div ref={stageRef} className="line" style={style} />;
}