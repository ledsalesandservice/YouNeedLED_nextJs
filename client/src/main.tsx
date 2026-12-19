import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// A page chunk that no longer exists (tab left open across a deploy) would
// otherwise leave a spinner or an error screen. Reload once to get the current
// build. Limited to once a minute so a real outage can't cause a reload loop.
window.addEventListener("vite:preloadError", (event) => {
  try {
    const k = "ynled-asset-reload";
    const last = Number(sessionStorage.getItem(k) || 0);
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem(k, String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);
