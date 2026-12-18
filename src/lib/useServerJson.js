import { useEffect, useState } from "react";
import { SERVER_URL } from "../context/SocketContext.jsx";

// GET a JSON route of the server (with the login cookie): { data, error }.
// data is null while loading; error is the server's message, if any.
export function useServerJson(path) {
  const [result, setResult] = useState({ data: null, error: "" });
  useEffect(() => {
    let gone = false;
    setResult({ data: null, error: "" });
    fetch(`${SERVER_URL}${path}`, { credentials: "include" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({ error: "The server is not answering: try again in a minute" }));
        if (!r.ok) throw new Error(body.error || `error ${r.status}`);
        if (!gone) setResult({ data: body, error: "" });
      })
      .catch((e) => { if (!gone) setResult({ data: null, error: e.message }); });
    return () => { gone = true; };
  }, [path]);
  return result;
}
