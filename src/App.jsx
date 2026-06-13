import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SocketProvider } from "./context/SocketContext";
import { UserProvider } from "./context/UserContext";
import { AuthSync } from "./context/AuthSync"
import Login from "./pages/Login";
import Lobbies from "./pages/Lobbies";
import Room from "./pages/Room";
import Game from "./pages/Game";
import "./index2.css";

export default function App() {

  return (
    <SocketProvider>
      <UserProvider>
        <AuthSync />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/lobbies" element={<Lobbies />} />
            <Route path="/room/:id" element={<Room />} />
            <Route path="/game/:id" element={<Game />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      </UserProvider>
    </SocketProvider>
  );
}
