import { createRoot } from "react-dom/client";
import "./tokens.css";
import "./vitrine/vitrine.css";
import "./passeio.css";
import Public, { publicRoutes } from "./Public";
import { Passeio } from "./tour";
import { useRoute } from "./router";
import { useAbertura } from "./vitrine/Home";
import Panel from "./Panel";

function App() {
  const route = useRoute();
  const [page, section, sub] = route.split("/");
  useAbertura(route);
  return (
    <>
      {page === "atelie" ? (
        <Panel section={section || "resumo"} sub={sub} />
      ) : (
        <Public route={publicRoutes.includes(page) ? route : "inicio"} />
      )}
      <Passeio route={route === "atelie" ? "atelie/resumo" : route} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
