import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { SocketProvider } from "./context/SocketContext";
import { UserProvider } from "./context/UserContext";
import { Fragment } from "react";
import { SettingsProvider, useSettings } from "./context/SettingsContext";
import Settings from "./pages/Settings";
import HowToPlay from "./pages/HowToPlay.jsx";
import HighScores from "./pages/HighScores.jsx";
import Profile from "./pages/Profile.jsx";
import { ConfirmEmail, ResetPassword } from "./pages/EmailLink.jsx";
import ConnectionStatus from "./pages/ConnectionStatus";
import StillHere from "./pages/StillHere";
import NameTaken from "./pages/NameTaken";
import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Lobbies from "./pages/Lobbies";
import Room from "./pages/Room";
import Game from "./pages/Game";
import Hands from "./pages/Hands";
import Replay from "./pages/Replay";
import Join from "./pages/Join";
import "./index2.css";
import "./styles/themes.css";
import "./styles/hebrewFont.css";

// Draw every page again when the language changes (their text comes from
// lib/i18n.js t(), which reads the current language).
function InLanguage({ children }) {
  const { settings } = useSettings();
  return <Fragment key={settings.language}>{children}</Fragment>;
}

export default function App() {

  return (
    <SettingsProvider>
      <SocketProvider>
        <UserProvider>
          <BrowserRouter>
            <InLanguage>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/lobbies" element={<Lobbies />} />
              <Route path="/room/:id" element={<Room />} />
              <Route path="/join/:id" element={<Join />} />
              <Route path="/game/:id" element={<Game />} />
              <Route path="/hands/:id" element={<Hands />} />
              <Route path="/replay/:id" element={<Replay />} />
              <Route path="/how-to-play" element={<HowToPlay />} />
              <Route path="/highscores" element={<HighScores />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/player/:id" element={<Profile />} />
              <Route path="/confirm-email" element={<ConfirmEmail />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/shared/:token" element={<Replay />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
            </InLanguage>
          </BrowserRouter>
          <InLanguage><ConnectionStatus /><StillHere /><NameTaken /><Welcome /></InLanguage>
        </UserProvider>
      </SocketProvider>
      <Settings />
    </SettingsProvider>
  );
}
