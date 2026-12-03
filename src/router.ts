import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { calm } from "./motion";

const read = () => {
  try {
    return decodeURIComponent(location.hash.slice(1)) || "inicio";
  } catch {
    return "inicio";
  }
};
const offsets = new Map<string, number>();
let pushed = false;
let origin: HTMLElement | null = null;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
// Guarda a fotografia tocada: é dela que a próxima página "cresce".
document.addEventListener(
  "click",
  (e) => {
    const a = (e.target as Element).closest?.<HTMLElement>("a[href^='#']");
    if (!a) return;
    pushed = a.getAttribute("href") !== "#" + read();
    origin = a.querySelector<HTMLElement>("[data-foto]");
  },
  true,
);
/** Navega por código como se fosse um link. */
export const go = (route: string, photo?: HTMLElement | null) => {
  if (read() === route) return;
  pushed = true;
  origin = photo ?? null;
  location.hash = route;
};
type Doc = Document & {
  startViewTransition?: (f: () => void) => { finished: Promise<void> };
};
const inView = (el: Element | null): el is HTMLElement => {
  if (!el?.isConnected) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
};
const photoOf = (id: string) =>
  document.querySelector<HTMLElement>(`[data-foto="${CSS.escape(id)}"]`);
const mainPhoto = () =>
  document.querySelector<HTMLElement>("[data-foto-principal]");
const productOf = (route: string) =>
  route.startsWith("produto/") ? route.slice(8) : "";
const isPanel = (route: string) => route.split("/")[0] === "atelie";

/** Troca de cena com continuidade visual; sem suporte, troca direto. */
export function transition(
  kind: string,
  update: () => void,
  after: () => void = () => {},
): Promise<void> {
  const d = document as Doc;
  const run = () => {
    flushSync(update);
    after();
  };
  if (!d.startViewTransition || calm() || document.hidden) {
    run();
    return Promise.resolve();
  }
  const root = document.documentElement;
  root.dataset.passagem = kind;
  return d
    .startViewTransition(run)
    .finished.catch(() => {})
    .then(() => {
      if (root.dataset.passagem === kind) delete root.dataset.passagem;
    });
}
const clear = (el: HTMLElement | null) => {
  if (el) el.style.viewTransitionName = "";
};
export function useRoute() {
  const [route, set] = useState(read);
  useEffect(() => {
    let current = read();
    let moving = false;
    const keep = () => {
      if (!moving) offsets.set(current, scrollY);
    };
    const change = () => {
      const next = read();
      if (next === current) return;
      const from = current,
        back = !pushed,
        entering = productOf(next),
        leaving = productOf(from);
      pushed = false;
      moving = true;
      current = next;
      let shared: HTMLElement | null = null;
      if (entering && !isPanel(from)) {
        const tapped = origin ?? (leaving ? null : photoOf(entering));
        shared = inView(tapped) ? tapped : null;
      } else if (leaving && !isPanel(next)) {
        const main = mainPhoto();
        shared = inView(main) ? main : null;
      }
      origin = null;
      if (shared) shared.style.viewTransitionName = "foto";
      const kind = shared
        ? "foto"
        : isPanel(from) && isPanel(next)
          ? "painel"
          : from.split("/")[0] === "catalogo" && next.startsWith("catalogo")
            ? "filtro"
            : "arco";
      let target: HTMLElement | null = null;
      void transition(
        kind,
        () => set(next),
        () => {
          clear(shared);
          const sameCatalog =
            from.split("/")[0] === "catalogo" && next.startsWith("catalogo");
          if (!sameCatalog || back)
            scrollTo(0, back ? (offsets.get(next) ?? 0) : 0);
          if (!shared) return;
          const found = entering ? mainPhoto() : photoOf(leaving);
          if (!inView(found)) return;
          target = found;
          target.style.viewTransitionName = "foto";
        },
      ).then(() => {
        clear(target);
        moving = false;
        const h = document.querySelector<HTMLElement>("main h1");
        if (
          h &&
          kind !== "filtro" &&
          !document.querySelector("dialog[open]") &&
          !(document.activeElement instanceof HTMLInputElement)
        ) {
          h.tabIndex = -1;
          h.focus({ preventScroll: true });
        }
      });
    };
    addEventListener("hashchange", change);
    addEventListener("scroll", keep, { passive: true });
    return () => {
      removeEventListener("hashchange", change);
      removeEventListener("scroll", keep);
    };
  }, []);
  return route;
}
