import Rectangle from "./Rectangle.jsx";
import { useState, useEffect, useRef } from "react";



export default function DiseaseCube({cityX, cityY, cityColor, disease}) {
  const stageRef = useRef(null);
  const [diseaseOrder, setDiseaseOrder] = useState(["Red", "Black", "Blue", "Yellow"])
  const [diseaseColorPositions, setDiseaseColorPositions] = useState([])
  const [pivetX, setPivetX] = useState(0)
  const [pivetY, setPivetY] = useState(0)

  useEffect(() => {
        const stage = stageRef.current?.parentElement;
        if (!stage) return;
   
        const calculate = () => {
                const { width, height } = stage.getBoundingClientRect();
                const scopPivetX =  (6 / width) * 1900 
                const scopPivetY =  (3 / height) * 1900 
                setPivetX(scopPivetX - 5)
                setPivetY(scopPivetY - 9)

                setDiseaseColorPositions([[cityX,       cityY + scopPivetY], 
                                          [cityX + scopPivetX,       cityY], 
                                          [cityX,       cityY - scopPivetY], 
                                          [cityX - scopPivetX,       cityY]
                                        ]);
                                }
   
   calculate();
   const observer = new ResizeObserver(calculate);
   observer.observe(stage);
   return () => observer.disconnect();
   }, [cityX, cityY]);


 useEffect(() => {
      const index = diseaseOrder.indexOf(cityColor);
      if (index === -1) return;

      setDiseaseOrder([
        cityColor,
        ...diseaseOrder.slice(0, index),
        ...diseaseOrder.slice(index + 1)
        ]);
  }, []);

 const culculateDiseaseColorPos = (i) => {
        // return diseaseColorPositions[i]
        const [disColorPosX, disColorPosY] = diseaseColorPositions[i]
        return  [disColorPosX, disColorPosY]
      };

const culculateDiseasePos = (disColorPosX, disColorPosY, amuont) => {
        const diseasePositions = []
        if (amuont >= 1) {
                let tempX, tempY
                [tempX, tempY] = [disColorPosX, disColorPosY]
                diseasePositions.push([tempX, tempY])
        }
        
        if (amuont >= 2){
                let tempX, tempY
                if (cityY > disColorPosY) [tempX, tempY] = [disColorPosX + pivetX, disColorPosY]
                if (cityX > disColorPosX) [tempX, tempY] = [disColorPosX ,    disColorPosY + pivetY]
                if (cityY < disColorPosY) [tempX, tempY] = [disColorPosX - pivetX,     disColorPosY]
                if (cityX < disColorPosX) [tempX, tempY] = [disColorPosX,     disColorPosY - pivetY]
                diseasePositions.push([tempX, tempY])

        }

        if (amuont >= 3) {
                let tempX, tempY
                if (cityY > disColorPosY) [tempX, tempY] = [disColorPosX - pivetX, disColorPosY]
                if (cityX > disColorPosX) [tempX, tempY] = [disColorPosX ,    disColorPosY - pivetY]
                if (cityY < disColorPosY) [tempX, tempY] = [disColorPosX + pivetX,     disColorPosY]
                if (cityX < disColorPosX) [tempX, tempY] = [disColorPosX,     disColorPosY + pivetY]
                diseasePositions.push([tempX, tempY])
        }

        return diseasePositions
};

return (
        <>
        <div ref={stageRef} style={{display : "none"}}/>
        {diseaseOrder.map((diseaseColor, i) => {
        if (diseaseColorPositions.length === 0) return null;
                console.log({pivetY})
        const [disColorPosX, disColorPosY] = culculateDiseaseColorPos(i);
        const amuont = disease[diseaseColor]
        if (amuont > 0){
                const diseasePositions = culculateDiseasePos(disColorPosX, disColorPosY, amuont)        
                return diseasePositions.map((diseasePosition, j) => {
                if (diseasePosition.length == 0) return         
                const [disPosX, disPosY] = diseasePosition
                return (
                <Rectangle key={[i,j]} width={15} height={15} x={disPosX} y={disPosY} color={diseaseColor}/>
                )
                });
        };
        return null;
})};
        </>
)
}