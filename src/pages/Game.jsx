import React from "react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStage, StageProvider } from "../context/StageContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { useUser } from "../context/UserContext";
import "../styles/Game.css";
import "../styles/Card.css";
import City from "./City.jsx";
import Line from "./Line.jsx";
import InfectionBar from "./InfectionBar.jsx";
import OutbreakBar from "./OutbreakBar.jsx";
import Deck from "./Deck.jsx";
import DesisTracker from "./DesisTracker.jsx";
import Button from "./Button.jsx";
import Players from "./Players.jsx";
export default function Game() {
  return (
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

  const [game, setGame] = useState();
  const [citiesData, setCitiesData] = useState();
  const [routes, setRoutes] = useState();

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) { navigate("/"); return; }
  }, [user, navigate]);

  // ── Fetch game from server ─────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    fetch(`http://localhost:5000/get_game/${id}`)
      .then((r) => r.json())
      .then(setGame)
      .catch(() => {});

    const onUpdate = (data) => setGame(data);
    socket.on("game_update", onUpdate);
    return () => socket.off("game_update", onUpdate);
  }, [socket, navigate]);

  // ── Sync cities and routes from game state ─────────────────────────────────
  useEffect(() => {
    if (!game) return;
    setCitiesData(game.game_state.cities);
    setRoutes(game.game_state.routes);
  }, [game]);

  // ── Map rendering ──────────────────────────────────────────────────────────
  const pad = 15;
  const remap = (v) => pad + (v / 100) * (100 - pad * 2);
  const cityDiameter = 50;

  // ── Player movement ────────────────────────────────────────────────────────
  const myPlayer = game?.game_state?.players?.find((p) => p.id === user?.id);
  const adjacentCities = (myPlayer && citiesData?.[myPlayer.city]?.routes) ?? [];

  const movePlayer = (cityName) => {
    socket.emit("move_player", { lobby_id: id, city: cityName, player: myPlayer});
  };

  const WRAP_ROUTES = new Set([
    "San Francisco-Tokyo",
    "San Francisco-Manila",
    "Sydney-Los Angeles",
  ]);

  const isWrapRoute = (a, b) =>
    WRAP_ROUTES.has(`${a}-${b}`) || WRAP_ROUTES.has(`${b}-${a}`);

  const renderRoads = () => {
    if (!routes || !citiesData) return null;
    return routes.map(([cityA, cityB], i) => {
      const a = citiesData[cityA];
      const b = citiesData[cityB];
      if (!a || !b) return null;

      const ax = remap(a.x), ay = remap(a.y);
      const bx = remap(b.x), by = remap(b.y);

      if (isWrapRoute(cityA, cityB)) {
        const left  = ax < bx ? { x: ax, y: ay } : { x: bx, y: by };
        const right = ax < bx ? { x: bx, y: by } : { x: ax, y: ay };
        const midY  = (left.y + right.y) / 2;
        return (
          <React.Fragment key={i}>
            <Line x1={left.x}  y1={left.y}  x2={0}   y2={midY} />
            <Line x1={right.x} y1={right.y} x2={100} y2={midY} />
          </React.Fragment>
        );
      }

      return <Line key={i} x1={ax} y1={ay} x2={bx} y2={by} />;
    });
  };

  const renderCities = () => {
    if (!citiesData) return null;
    return Object.entries(citiesData).map(([name, city]) => (
      <City
        key={name}
        name={name}
        pad={pad}
        diameter={cityDiameter}
        onClick={adjacentCities.includes(name) ? () => movePlayer(name) : undefined}
        {...city}
      />
    ));
  };

  const renderButtons = () => {
    // TODO: replace the console.logs with real handlers / socket emits
    return (
      <>
        {/* Action buttons: between OutbreakBar and DesisTracker */}
        <Button x={12} y={84} label="display cards"          onClick={() => console.log("display cards")} />
        <Button x={12} y={88} label="build research station" onClick={() => console.log("build research station")} />
        <Button x={12} y={92} label="make a cure"            onClick={() => console.log("make a cure")} />

        {/* Color buttons: under each DesisTracker rectangle (same x values) */}
        <Button x={20} y={95} label="blue"   onClick={() => console.log("blue")} />
        <Button x={30} y={95} label="red"    onClick={() => console.log("red")} />
        <Button x={40} y={95} label="yellow" onClick={() => console.log("yellow")} />
        <Button x={50} y={95} label="black"  onClick={() => console.log("black")} />
      </>
    );
  };


  return (
    <div className="stage" ref={stageRef}>
      {renderRoads()}
      {renderCities()}
      <Players players={game?.game_state?.players} citiesData={citiesData} pad={pad} diameter={cityDiameter} />
      <InfectionBar deckLeft={`${remap(66.47)}%`} />
      <OutbreakBar />
      <Deck pad={pad} />
      <DesisTracker />
      {renderButtons()}
    </div>
  );
}