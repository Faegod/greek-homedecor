import { normalize } from "../catalog";

/* Desenhos a traço dos materiais, para reconhecer sem precisar ler. */
const art: [RegExp, string][] = [
  [/cera|parafina/, "M10 34h28v8H10zM14 34c0-6 3-7 3-12h14c0 5 3 6 3 12M19 22c0-5 5-6 5-13 0 7 5 8 5 13"],
  [/essenc|fragran|base|oleo/, "M24 6c7 10 12 16 12 23a12 12 0 0 1-24 0C12 22 17 16 24 6zM18 30a6 6 0 0 0 6 6"],
  [/pavio/, "M16 44V14M24 44V10M32 44V16M16 14c-3-3-1-6 0-9 1 3 3 6 0 9zM24 10c-3-3-1-5 0-8 1 3 3 5 0 8zM32 16c-3-3-1-6 0-9 1 3 3 6 0 9z"],
  [/pote|vidro|copo/, "M11 10h26l-2 30a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3zM12 20h24"],
  [/frasco|garrafa/, "M20 5h8v9h-8zM20 14c-6 3-8 6-8 11v15a3 3 0 0 0 3 3h18a3 3 0 0 0 3-3V25c0-5-2-8-8-11M12 28h24"],
  [/tampa/, "M9 20c0-4 7-6 15-6s15 2 15 6v9c0 4-7 6-15 6S9 33 9 29zM9 20c0 4 7 6 15 6s15-2 15-6"],
  [/rotulo|etiqueta/, "M7 14h22l12 10-12 10H7zM30 24h.1M12 21h10M12 27h8"],
  [/caixa|embalag/, "M6 16l18-8 18 8v18l-18 8-18-8zM6 16l18 8 18-8M24 24v18"],
  [/sacola/, "M10 16h28l2 27H8zM17 20v-6a7 7 0 0 1 14 0v6"],
  [/corante|tinta/, "M16 6h16v8l4 4v24H12V18l4-4zM12 26h24M20 32h8"],
  [/vareta/, "M15 20h18v20a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3zM19 20L12 4M23 20L22 3M26 20l4-17M29 20l8-14"],
  [/fita|laco/, "M24 22C14 8 5 12 8 20c2 6 10 5 16 2zM24 22c10-14 19-10 16-2-2 6-10 5-16 2zM22 24L12 42M26 24l10 18"],
  [/cristal|cristais|pedra/, "M16 8h16l9 11-17 23L7 19zM7 19h34M16 19l8 23 8-23-8-11z"],
  [/decorativ|flor/, "M19 24a5 5 0 1 0 10 0a5 5 0 1 0-10 0M24 19c-5-5-3-13 0-13s5 8 0 13M29 24c5-5 13-3 13 0s-8 5-13 0M24 29c5 5 3 13 0 13s-5-8 0-13M19 24c-5 5-13 3-13 0s8-5 13 0"],
];
export function DesenhoMaterial({
  name,
  size = 48,
}: {
  name: string;
  size?: number;
}) {
  const n = normalize(name);
  const d =
    art.find(([r]) => r.test(n))?.[1] ?? "M10 18l14-8 14 8v14l-14 8-14-8z";
  return (
    <svg
      className="desenho"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
/** Vela que se gasta conforme os dias parados. */
export function VelaIdade({ days, limit }: { days: number; limit: number }) {
  const left = Math.max(0.14, 1 - days / (limit * 4));
  const h = 44 * left,
    top = 62 - h;
  const tone = days >= limit * 3 ? 2 : days >= limit * 2 ? 1 : 0;
  return (
    <svg
      className={"vela-idade t" + tone}
      width="44"
      height="72"
      viewBox="0 0 44 72"
      aria-hidden="true"
    >
      <ellipse cx="22" cy="63" rx="20" ry="5" fill="#ccd2cc" />
      <path
        className="vela-cera"
        d={`M10 62V${top}q6 ${left < 0.6 ? 4 : 1} 12 1t12-1V62q-12 5-24 0z`}
      />
      <path d={`M22 ${top + 1}v-6`} stroke="#0c0c2b" strokeWidth="1.8" />
      <path
        d={`M22 ${top - 4}c-5-3-2-7 0-11 2 4 5 8 0 11z`}
        fill="#ffb648"
      />
    </svg>
  );
}
/** Nível do material num frasco: quanto tem e onde fica o mínimo. */
export function Nivel({
  qty,
  min,
  level,
}: {
  qty: number;
  min: number;
  level: 0 | 1 | 2;
}) {
  const full = Math.max(min * 3, qty, 0.0001);
  const fill = Math.min(1, qty / full),
    mark = Math.min(1, min / full);
  const shape =
    "M11 3h12v8c6 3 8 6 8 11v27a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V22c0-5 2-8 8-11z";
  return (
    <svg
      className={"nivel l" + level}
      width="34"
      height="56"
      viewBox="0 0 34 56"
      aria-hidden="true"
    >
      <clipPath id="frasco-nivel">
        <path d={shape} />
      </clipPath>
      <g clipPath="url(#frasco-nivel)">
        <rect width="34" height="56" fill="#fff" />
        <rect
          className="nivel-agua"
          y="10"
          width="34"
          height="43"
          style={{ transform: `scaleY(${fill})` }}
        />
        <path
          d={`M0 ${53 - mark * 43}h34`}
          stroke="#0c0c2b"
          strokeDasharray="3 3"
          strokeWidth="1.2"
        />
      </g>
      <path d={shape} fill="none" stroke="#0c0c2b" strokeWidth="1.6" />
    </svg>
  );
}
