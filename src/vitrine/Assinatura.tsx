import { useRef } from "react";
import { Foto, Ondas } from "../brand";
import { mix, span, useScene } from "../motion";

/*
  Assinatura da marca: visto de cima, o olho do logotipo é uma vela.
  Os quatro círculos são desenhados em projeção. Ao rolar, o ponto de vista
  desce, as camadas se separam (vidro, cera, aroma, pavio), voltam a se
  encaixar e a vela acende.
*/
const R = 150;
type Disc = { r: number; z0: number; z1: number };
const layers = ["pavio", "aroma", "cera", "vidro"] as const;

export default function Assinatura() {
  const scene = useRef<HTMLElement>(null);
  const el = useRef<Record<string, SVGElement | null>>({});
  const keep = (k: string) => (n: SVGElement | null) => {
    el.current[k] = n;
  };
  const set = (k: string, attrs: Record<string, string | number>) => {
    const n = el.current[k];
    if (!n) return;
    for (const a in attrs) n.setAttribute(a, String(attrs[a]));
  };
  useScene(scene, (p) => {
    const root = scene.current;
    if (!root) return;
    const tilt = span(p, 0.1, 0.46),
      apart = span(p, 0.2, 0.42) * (1 - span(p, 0.54, 0.68)),
      lit = span(p, 0.68, 0.78),
      open = span(p, 0.78, 0.94);
    const ang = mix(0, 77, tilt) * (Math.PI / 180),
      k = Math.cos(ang),
      s = Math.sin(ang);
    const y = (z: number) => -z * s;
    const gap = apart * 92;
    const pot: Disc = { r: R, z0: -235, z1: 0 };
    const wax: Disc = {
      r: mix(0.6, 0.93, tilt) * R,
      z0: -60 + gap,
      z1: mix(-18, 6, apart) + gap,
    };
    const pool: Disc = {
      r: mix(0.38, 0.6, tilt) * R,
      z0: wax.z1 + gap * 0.8,
      z1: wax.z1 + gap * 0.8 + 3 + apart * 7,
    };
    const wick: Disc = {
      r: mix(0.156 * R, 3.4, tilt),
      z0: pool.z1 + gap * 0.5,
      z1: pool.z1 + gap * 0.5 + mix(2, 38, tilt),
    };
    const body = ({ r, z0, z1 }: Disc) =>
      `M${-r} ${y(z1)}V${y(z0)}A${r} ${r * k} 0 0 0 ${r} ${y(z0)}V${y(z1)}A${r} ${r * k} 0 0 1 ${-r} ${y(z1)}Z`;
    const top = ({ r, z1 }: Disc) => ({ rx: r, ry: r * k, cy: y(z1) });
    set("sombra", {
      rx: R * 1.16,
      ry: R * 1.16 * k,
      cy: y(pot.z0) + 8 * s,
      opacity: 0.34 * tilt,
    });
    set("boca", top(pot));
    set("dentro", {
      cy: y(pot.z1),
      rx: R * 0.955,
      ry: R * 0.955 * k,
      opacity: tilt,
    });
    set("cera", { d: body(wax) });
    set("cera-topo", top(wax));
    set("aroma", { d: body(pool) });
    set("aroma-topo", top(pool));
    set("pavio", { d: body(wick) });
    set("pavio-topo", top(wick));
    // parede da frente do pote, por cima da cera
    set("frente", {
      d: `M${-R} ${y(pot.z1)}A${R} ${R * k} 0 0 0 ${R} ${y(pot.z1)}V${y(pot.z0)}A${R} ${R * k} 0 0 1 ${-R} ${y(pot.z0)}Z`,
    });
    set("brilho", {
      d: `M${-R * 0.8} ${y(pot.z1) + R * k * 0.6}V${y(pot.z0) + R * k * 0.6}L${-R * 0.6} ${y(pot.z0) + R * k * 0.8}V${y(pot.z1) + R * k * 0.8}Z`,
      opacity: 0.16 * tilt,
    });
    set("rotulo", {
      transform: `translate(0 ${y(-124) + R * k * 0.98}) scale(1 ${Math.max(0.001, s)})`,
      opacity: span(p, 0.36, 0.5),
    });
    set("chama", {
      transform: `translate(0 ${y(wick.z1)}) scale(${lit})`,
      opacity: lit > 0.02 ? 1 : 0,
    });
    set("clarao", { cy: y(wick.z1) - 40, opacity: lit * 0.9 });
    // as camadas sobem no meio da cena: recentraliza o conjunto
    set("vela", {
      transform: `translate(0 ${mix(0, -104, tilt) + apart * 118})`,
    });
    const at: Record<(typeof layers)[number], number> = {
      pavio: y((wick.z0 + wick.z1) / 2),
      aroma: y(pool.z1),
      cera: y((wax.z0 + wax.z1) / 2),
      vidro: y(-150),
    };
    layers.forEach((n, i) => {
      const on =
        span(p, 0.27 + i * 0.025, 0.36 + i * 0.025) *
        (1 - span(p, 0.5, 0.56));
      set("n-" + n, { transform: `translate(0 ${at[n]})`, opacity: on });
      set("l-" + n, { "stroke-dashoffset": 1 - on });
    });
    const st = root.style;
    st.setProperty("--noite-on", String(span(p, 0.55, 0.8) ** 1.6));
    st.setProperty("--um", String(1 - span(p, 0.12, 0.22)));
    st.setProperty(
      "--dois",
      String(span(p, 0.24, 0.32) * (1 - span(p, 0.5, 0.57))),
    );
    st.setProperty("--tres", String(span(p, 0.7, 0.8)));
    st.setProperty("--aroma-on", String(span(p, 0.74, 0.98)));
    st.setProperty("--porta", String(open));
    root.dataset.aceso = lit > 0.5 ? "sim" : "nao";
  });
  return (
    <section
      ref={scene}
      className="assinatura"
      aria-label="Do olho grego à vela"
    >
      <div className="assinatura-palco">
        <div className="assinatura-noite" />
        <div className="assinatura-foto esq" aria-hidden="true">
          <Foto id="amor-delicado" alt="" />
        </div>
        <div className="assinatura-foto dir" aria-hidden="true">
          <Foto id="wax-melts" alt="" />
        </div>
        <Ondas className="assinatura-ondas" />
        <svg
          className="assinatura-vela"
          viewBox="-330 -330 660 660"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="vidro" x1="0" x2="1">
              <stop offset="0" stopColor="#010380" />
              <stop offset=".24" stopColor="#1216d2" />
              <stop offset=".62" stopColor="#0104b3" />
              <stop offset="1" stopColor="#02035f" />
            </linearGradient>
            <linearGradient id="marfim" x1="0" x2="1">
              <stop offset="0" stopColor="#d9d3b4" />
              <stop offset=".35" stopColor="#fffde8" />
              <stop offset="1" stopColor="#d2cba9" />
            </linearGradient>
            <radialGradient id="clarao">
              <stop offset="0" stopColor="#ffe9a8" stopOpacity=".75" />
              <stop offset=".35" stopColor="#ffd27a" stopOpacity=".24" />
              <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g ref={keep("vela")}>
            <ellipse
              ref={keep("clarao")}
              rx="300"
              ry="300"
              fill="url(#clarao)"
              opacity="0"
            />
            <ellipse ref={keep("sombra")} fill="#01012a" opacity="0" />
            <ellipse ref={keep("boca")} rx={R} ry={R} fill="#0104b3" />
            <ellipse ref={keep("dentro")} fill="#02035f" opacity="0" />
            <path ref={keep("cera")} fill="url(#marfim)" />
            <ellipse ref={keep("cera-topo")} fill="#fffde8" />
            <path ref={keep("aroma")} fill="#3fa6d4" />
            <ellipse ref={keep("aroma-topo")} fill="#63c5ee" />
            <path ref={keep("pavio")} fill="#0c0c2b" />
            <ellipse ref={keep("pavio-topo")} fill="#0c0c2b" />
            <path ref={keep("frente")} fill="url(#vidro)" />
            <path ref={keep("brilho")} fill="#fff" opacity="0" />
            <g ref={keep("rotulo")} opacity="0">
              <rect x="-62" y="-48" width="124" height="96" fill="#fffde8" />
              <circle cy="-17" r="17" fill="#0104b3" />
              <circle cy="-17" r="10.2" fill="#fffde8" />
              <circle cy="-17" r="6.5" fill="#63c5ee" />
              <circle cy="-17" r="2.6" fill="#0c0c2b" />
              <text y="20" textAnchor="middle" className="rotulo-nome">
                Greek HomeDecor
              </text>
              <text y="35" textAnchor="middle" className="rotulo-sub">
                vela artesanal
              </text>
            </g>
            <g ref={keep("chama")} opacity="0">
              <g className="chama">
                <path
                  d="M0 4C-19 -8 -21 -30 -8 -50C-4 -58 -1 -66 1 -80C13 -62 24 -44 20 -22C18 -9 10 1 0 4Z"
                  fill="#ffb648"
                />
                <path
                  d="M0 2C-10 -5 -12 -19 -5 -32C-2 -38 0 -44 1 -52C8 -40 13 -28 11 -15C9 -6 5 0 0 2Z"
                  fill="#fff6cf"
                />
              </g>
            </g>
            {layers.map((n, i) => (
              <g key={n} ref={keep("n-" + n)} opacity="0" className="camada-nome">
                <line
                  ref={keep("l-" + n)}
                  x1={i % 2 ? -168 : 168}
                  x2={i % 2 ? -208 : 208}
                  pathLength={1}
                  strokeDasharray="1"
                />
                <text
                  x={i % 2 ? -218 : 218}
                  dy=".34em"
                  textAnchor={i % 2 ? "end" : "start"}
                >
                  {n}
                </text>
              </g>
            ))}
          </g>
        </svg>
        <div className="assinatura-texto um">
          <h2>De cima, uma vela é um olho.</h2>
          <p>O mesmo que está no nosso selo.</p>
        </div>
        <div className="assinatura-texto dois">
          <h2>Camada por camada.</h2>
          <p>Vidro, cera, aroma e pavio, montados à mão.</p>
        </div>
        <div className="assinatura-texto tres no-escuro">
          <h2>De frente, é luz em casa.</h2>
          <a
            className="btn claro"
            href="#catalogo/0"
            onFocus={(e) => {
              // pelo teclado, leva direto à vela acesa
              if (e.currentTarget.matches(":focus-visible"))
                scene.current?.scrollIntoView({ block: "end" });
            }}
          >
            Ver velas aromáticas
          </a>
        </div>
      </div>
    </section>
  );
}
