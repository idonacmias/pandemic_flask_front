import { Colors } from "./Colors.jsx"; 



export default function CityLabel({x, y, diameter, name}) {
  return (

    <label style={{
            position: "absolute",
            left: `${x}%`,
            top: `calc(${y}% + ${diameter / 2}px)`,
            transform: "translateX(-50%)",
            background: `${Colors['Black']}`,
            }}>
            {name}
           </label>
   )}