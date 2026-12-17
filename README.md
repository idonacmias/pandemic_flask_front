# Lobbies — Real-time Rooms App

Flask (SocketIO) backend + React frontend, fully separated.

## Structure

```
back/          Flask API — port 5000
  app.py
  requirements.txt

front/         React app — port 8000
  src/
    context/
      SocketContext.jsx   shared socket.io-client instance
      UserContext.jsx     logged-in user state
    pages/
      Login.jsx           enter your name
      Lobbies.jsx         list/create rooms
      Room.jsx            members + chat
    App.jsx               router
    index.css             global styles
```

## Quick Start

### Backend (Flask)

```bash
cd back
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
# → http://localhost:5000
```

### Frontend (React)

```bash
cd front
npm install
npm start
# → http://localhost:8000 (Vite; VITE_SERVER_URL=... picks another backend)
```

### Checks

```bash
npm run lint      # ESLint
npm test          # unit tests (Vitest)
npm run build     # production build in build/
npm run e2e       # browser tests: starts its own backend (../back, or BACKEND_DIR)
                  # and frontend on other ports with a throwaway database.
                  # First time: npx playwright install chromium
                  # (or E2E_CHROME=1 to use the installed Google Chrome)
```

Open multiple browser tabs and test real-time sync!

## Features

- **UUID** per user and per room (generated server-side)
- **Login** — pick any name; server assigns a unique ID
- **Lobbies list** — live-updated via `lobbies_updated` socket event
- **Create room** — name your room; you become the creator (👑)
- **Join/leave** — room disappears when the last member leaves
- **Members sidebar** — shows all members, highlights creator + yourself
- **In-room chat** — messages broadcast to all room members
