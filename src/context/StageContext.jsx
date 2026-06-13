import {createContext, useContext, useState, useRef, useEffect} from "react"

const StageContext = createContext(null);

export function StageProvider({children}) {
    const stageRef = useRef(null);
    const [dimensions, setDimensions] = useState({ width : 0, hight : 0});
    const [pivot, setPivot] = useState({ x : 0, y : 0});

    useEffect (() => {
        const stage = stageRef.current;
        if (!stage) return;

        const calculate = () => {
            const { width, height } = stage.getBoundingClientRect();
            setDimensions({ width, height });
            setPivot({
                x : (6 / width) * 100,
                y : (6 / height) * 100,
            });
        };
        calculate();
        const observer = new ResizeObserver(calculate);
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    return (
        <StageContext.Provider value={{ dimensions, pivot, stageRef }}>
            {children}
        </StageContext.Provider>
        );
}

export const useStage = () => useContext(StageContext);