import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Public from "./Public";
import Panel from "./Panel";
import "./style.css";
function App() {
  const [route, set] = useState(location.hash.slice(1) || "inicio");
  useEffect(() => {
    const sync = () => set(location.hash.slice(1) || "inicio");
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  if (route.split("/")[0] === "atelie")
    return <Panel section={route.split("/")[1] || "resumo"} />;
  return (
    <Public
      route={
        ["inicio", "sobre", "encomendas", "galeria", "catalogo"].includes(
          route.split("/")[0],
        )
          ? route
          : "inicio"
      }
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
