import { useEffect, useRef, type ReactNode } from "react";
import { asset, photo } from "./catalog";
import { calm, useReveal } from "./motion";

/** O olho do logotipo, em vetor. Com `segue`, a pupila acompanha o cursor. */
export function Olho({
  size = 40,
  segue = false,
  className = "",
}: {
  size?: number;
  segue?: boolean;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!segue || calm() || !matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - r.x - r.width / 2,
          dy = e.clientY - r.y - r.height / 2,
          d = Math.hypot(dx, dy) || 1,
          far = Math.min(1, d / 260) * 7;
        el.style.setProperty("--ox", (dx / d) * far + "px");
        el.style.setProperty("--oy", (dy / d) * far + "px");
      });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
    };
  }, [segue]);
  return (
    <svg
      ref={ref}
      className={"olho-svg " + className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="50" fill="var(--olho-fora, #0104b3)" />
      <circle cx="50" cy="50" r="30" fill="#fffde8" />
      <g className="pupila">
        <circle cx="50" cy="50" r="19" fill="#63c5ee" />
        <circle cx="50" cy="50" r="7.8" fill="#0c0c2b" />
      </g>
    </svg>
  );
}
export function Meandro({
  n = 24,
  className = "",
}: {
  n?: number;
  className?: string;
}) {
  return (
    <svg
      className={"meandro " + className}
      viewBox={`0 0 ${n * 32} 24`}
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          pathLength={1}
          style={{ "--i": i } as React.CSSProperties}
          transform={`translate(${i * 32})`}
          d="M0 22H27V2H6V15H19V9"
        />
      ))}
    </svg>
  );
}
/** Faixa de meandro que se desenha ao entrar na tela. */
export function Faixa({ className = "" }: { className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={"faixa " + className} aria-hidden="true">
      <Meandro n={46} />
    </div>
  );
}
export function Ondas({ className = "" }: { className?: string }) {
  return (
    <svg
      className={"ondas " + className}
      viewBox="0 0 120 400"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {[20, 60, 100].map((x, i) => (
        <path
          key={x}
          pathLength={1}
          style={{ "--i": i } as React.CSSProperties}
          d={`M${x} 400C${x - 26} 340 ${x + 26} 290 ${x} 235S${x + 24} 150 ${x} 105S${x - 20} 40 ${x} 0`}
        />
      ))}
    </svg>
  );
}
export function Brand({ href = "#inicio" }: { href?: string }) {
  return (
    <a href={href} className="marca" aria-label="Greek HomeDecor, início">
      <Olho size={42} segue />
      <span aria-hidden="true">
        Greek HomeDecor
        <small>Ateliê artesanal</small>
      </span>
    </a>
  );
}
export const Selo = ({ size = 120 }: { size?: number }) => (
  <img
    className="selo"
    src={asset("logo.png")}
    width={size}
    height={size}
    alt="Selo Greek HomeDecor — vela aromática artesanal"
  />
);
/** Título que sobe linha a linha. */
export function Linhas({
  as: Tag = "h2",
  lines,
  className = "",
  id,
}: {
  as?: "h1" | "h2" | "h3";
  lines: ReactNode[];
  className?: string;
  id?: string;
}) {
  const ref = useReveal<HTMLHeadingElement>();
  return (
    <Tag ref={ref} id={id} className={"r-linhas " + className}>
      {lines.map((l, i) => (
        <span
          className="r-linha"
          key={i}
          style={{ "--i": i } as React.CSSProperties}
        >
          <span>{l} </span>
        </span>
      ))}
    </Tag>
  );
}
/** Fotografia que se revela subindo por dentro do arco. */
export function Foto({
  id,
  alt,
  forma = "arco",
  className = "",
  i = 0,
  eager = false,
  produto,
  principal = false,
}: {
  id: string;
  alt: string;
  forma?: "arco" | "reta" | "olho";
  className?: string;
  i?: number;
  eager?: boolean;
  /** liga a foto ao produto para a continuidade entre páginas */
  produto?: string;
  principal?: boolean;
}) {
  // quem observa a entrada na tela é a moldura: o recorte da própria foto
  // a tornaria invisível para o observador
  const ref = useReveal<HTMLDivElement>();
  const mark = principal
    ? { "data-foto-principal": "" }
    : produto
      ? { "data-foto": produto }
      : {};
  return (
    <div
      ref={ref}
      className={className}
      style={{ "--i": i } as React.CSSProperties}
    >
      <div
        className={`foto r-arco ${{ arco: "arco", reta: "reto", olho: "olho" }[forma]}`}
        {...mark}
      >
        <img
          src={photo(id)}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
        />
      </div>
    </div>
  );
}
export function Sobe({
  children,
  className = "",
  i = 0,
}: {
  children: ReactNode;
  className?: string;
  i?: number;
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={"r-sobe " + className}
      style={{ "--i": i } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
