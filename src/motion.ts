import { useEffect, useRef, type RefObject } from "react";
/** Espelho dos tokens de movimento definidos em tokens.css. */
export const ease = {
  cal: "cubic-bezier(.16,1,.3,1)",
  porta: "cubic-bezier(.76,0,.18,1)",
  toque: "cubic-bezier(.34,1.4,.64,1)",
};
export const ms = { toque: 160, gesto: 320, cena: 720 };
export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

let seen: IntersectionObserver | null = null;
/** Marca o elemento com data-visto quando ele entra na tela. */
export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    seen ??= new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.setAttribute("data-visto", "");
          seen!.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );
    seen.observe(el);
    return () => seen?.unobserve(el);
  }, []);
  return ref;
}
/** Entrega o progresso (0–1) de uma cena fixa enquanto ela está na tela. */
export function useScene(
  ref: RefObject<HTMLElement | null>,
  draw: (p: number) => void,
) {
  const fn = useRef(draw);
  fn.current = draw;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (calm()) {
      fn.current(1);
      return;
    }
    let frame = 0,
      active = false,
      shown = -1;
    const target = () => {
      const r = el.getBoundingClientRect(),
        run = r.height - innerHeight;
      return run <= 0 ? 1 : clamp(-r.top / run);
    };
    const tick = () => {
      const t = target();
      // aproxima aos poucos: a roda do mouse anda em degraus, a cena não
      shown =
        shown < 0 || Math.abs(t - shown) < 0.0006
          ? t
          : shown + (t - shown) * 0.16;
      fn.current(shown);
      frame = active && shown !== t ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (active && !frame) frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((list) => {
      active = list[list.length - 1].isIntersecting;
      wake();
    });
    io.observe(el);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    fn.current(target());
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
    };
  }, [ref]);
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Trecho [a,b] do progresso, suavizado. */
export const span = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
