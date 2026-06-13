import "../styles/Circle.css";
import { Colors } from "./Colors.jsx"; 

export default function Circle({
  x = 50,
  y = 50,
  diameter = 10,
  color = "White",
}) {
  return (
        <div
           className="circle"
           style={{
             left: `${x}%`,
             top: `${y}%`,
             width: diameter,
             height: diameter,
             background: `${Colors[color]}`
           }}
         />
  );
}


