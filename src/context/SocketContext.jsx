// import { createContext, useContext, useEffect, useRef, useState } from "react";
// import { io } from "socket.io-client";

// const SocketContext = createContext(null);

// export function SocketProvider({ children }) {
//   const socketRef = useRef(null);
//   const [socket, setSocket] = useState(null);

//   useEffect(() => {
//     const s = io("http://localhost:5000", { transports: ["websocket"] });
//     socketRef.current = s;
//     setSocket(s);
//     return () => s.disconnect();
//   }, []);

//   return (
//     <SocketContext.Provider value={socket}>
//       {children}
//     </SocketContext.Provider>
//   );
// }

// export const useSocket = () => useContext(SocketContext);



import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

// Create socket ONCE outside the component, at module level
const socket = io("http://localhost:5000", { transports: ["websocket"] });

export function SocketProvider({ children }) {
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);