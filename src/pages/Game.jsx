import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStage, StageProvider } from "../context/StageContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { useUser } from "../context/UserContext";
import "../styles/Game.css";
import Rectangle from "./Rectangle.jsx";
import City from "./City.jsx";
import Circle from "./Circle.jsx";
import Line from "./Line.jsx";

export default function Game() {
    return(
        <StageProvider>
          <GameBoard />
        </StageProvider>
        );
  }


function GameBoard() {
  const { stageRef } = useStage();
  const { id } = useParams();
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();
 
// data from server///////////////////////////////////////
  const citiesData = {"red_city_1" : {color : "Red", 
                                      x : 25, 
                                      y: 25, 
                                      road : ["blue_city_1"],
                                      isResearchStation : true,
                                      disease : {"Red" : 3,
                                                 "Blue" : 3,
                                                 "Yellow" : 3,
                                                 "Black" : 3}
                                      },
                     
                     "blue_city_1": {color : "Blue", 
                                     x : 70, 
                                     y: 70, 
                                     road : ["red_city_1"],
                                     disease : {"Red" : 1,
                                                "Blue" : 1,
                                                "Yellow" : 1,
                                                "Black" : 1}
                                      },
                     
                     "yellow_city_1" : {color: "Yellow", 
                                        x: 50, 
                                        y: 80, 
                                        road: ["blue_city_1"],
                                        disease : {"Red" : 2,
                                                   "Blue" : 2,
                                                   "Yellow" : 2,
                                                   "Black" : 2}
                                         }
                   }
  const citiesConections = [["red_city_1","blue_city_1"], ["blue_city_1", "yellow_city_1"]]
 
  // const playerDeack = []
// end data from server///////////////////////////////////////

  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const bottomRef = useRef(null);



  const [gameId, setGameId] = useState(() => {
    return localStorage.getItem("gameId") ?? null;
  });

  useEffect(() => {
    if (gameId) localStorage.setItem("gameId", gameId);
    else localStorage.removeItem("gameId");
  }, [gameId]);



  useEffect(() => {
    if (!user) { navigate("/"); return; }
  }, [user, navigate]);

  useEffect(() => {
    if (!socket || !user) return;
    const onMessage = (msg) => setMessages((prev) => [...prev, msg]);
    socket.on("new_message", onMessage);
    return () => socket.off("new_message", onMessage);
  }, [socket, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  

  const renderRoads = () => {
    return citiesConections.map(([firstCityName, secondCityName], i) => {
      const firstCity  = citiesData[firstCityName];
      const secondCity = citiesData[secondCityName];
      return (
        <Line
          key={i}
          x1={firstCity.x}  y1={firstCity.y}
          x2={secondCity.x} y2={secondCity.y}
        />
      );
    });
  };
 

  const renderCities = () => {
    return Object.entries(citiesData).map(([name, city]) => {
      return (
        <City key={name} name={name} {...city}/>
        ); 
    });
  };


  return (
    <div className="stage" ref={stageRef}>
      {renderRoads()}
      {renderCities()}

  </div>
  );
}


