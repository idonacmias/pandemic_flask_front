import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SocketProvider } from "./context/SocketContext";
import { UserProvider } from "./context/UserContext";
import { SettingsProvider } from "./context/SettingsContext";
import Settings from "./pages/Settings";
import ConnectionStatus from "./pages/ConnectionStatus";
import Login from "./pages/Login";
import Lobbies from "./pages/Lobbies";
import Room from "./pages/Room";
import Game from "./pages/Game";
import Hands from "./pages/Hands";
import Replay from "./pages/Replay";
import Join from "./pages/Join";
import "./index2.css";
import "./styles/themes.css";

export default function App() {

  return (
    <SettingsProvider>
      <SocketProvider>
        <UserProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/lobbies" element={<Lobbies />} />
              <Route path="/room/:id" element={<Room />} />
              <Route path="/join/:id" element={<Join />} />
              <Route path="/game/:id" element={<Game />} />
              <Route path="/hands/:id" element={<Hands />} />
              <Route path="/replay/:id" element={<Replay />} />
              <Route path="/shared/:token" element={<Replay />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </BrowserRouter>
          <ConnectionStatus />
        </UserProvider>
      </SocketProvider>
      <Settings />
    </SettingsProvider>
  );
}
