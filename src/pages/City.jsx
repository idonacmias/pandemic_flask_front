import Circle from "./Circle.jsx";
import Line from "./Line.jsx";
import Rectangle from "./Rectangle.jsx";
import DiseaseCube from "./DiseaseCube.jsx"; 
import CityLabel from "./CityLabel.jsx";
import "../styles/City.css";

import { useState, useEffect, useRef } from "react";


export default function City({ x, y, color, name, disease, diameter = 50, isResearchStation=false}) {
                                                   
 
  const renderCity = () => {
      return <Circle x={x} y={y} color={color} diameter={diameter}/>
  };

  const renderReserchStation = () => {
        if (isResearchStation){
          return <Circle x={x} y={y} color={"White"} diameter={25}/>
        }
  };

  const renderDisease = () => {
      return <DiseaseCube cityX={x} cityY={y} cityColor={color} disease={disease}/>     
  };

  const renderLabel = () => {
    return <CityLabel x={x} y={y} diameter={diameter} name={name}/> 
  };

  return (
    <>
      {renderCity()}
      {renderReserchStation()}
      {renderDisease()}
      {renderLabel()}
    </>
  );
}
