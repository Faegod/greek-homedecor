import { useEffect, useState } from "react";
import { ArrowRight, Gift, Instagram } from "lucide-react";
import { cats, chapters, instagram, itemOf, moments, photo } from "../catalog";
import { Faixa, Foto, Linhas, Meandro, Olho, Ondas, Sobe } from "../brand";
import { useReveal } from "../motion";
import Assinatura from "./Assinatura";

function Hero() {
  const ref = useReveal<HTMLElement>();
  const niches = [
    { photo: "bella-vida", item: "bella-vida" },
    { photo: "english-pear-kit", item: "english-pear-kit" },
    { photo: "natal", item: "natal" },
  ];
  return (
    <section ref={ref} className="hero">
      <div className="hero-luz" aria-hidden="true" />
      <div className="hero-texto">
        <h1>
          {["Para usar,", "decorar e", "presentear."].map((l, i) => (
            <span
              className="r-linha"
              key={l}
              style={{ "--i": i } as React.CSSProperties}
            >
              <span>{l} </span>
            </span>
          ))}
        </h1>
        <p className="r-sobe" style={{ "--i": 4 } as React.CSSProperties}>
          Velas, aromas e presentes feitos à mão em Brasília.
        </p>
        <div
          className="hero-acoes r-sobe"
          style={{ "--i": 5 } as React.CSSProperties}
        >
          <a className="btn" href="#colecoes">
            Entrar no ateliê
          </a>
          <a className="elo" href="#catalogo">
            Ver o catálogo
          </a>
        </div>
      </div>
      <div className="arcada">
        {niches.map((n, i) => (
          <a
            key={n.item}
            className={"nicho n" + i}
            href={"#produto/" + n.item}
            style={{ "--i": i } as React.CSSProperties}
          >
            <div className="nicho-vao r-arco">
              <div className="foto arco" data-foto={n.item}>
                <img
                  src={photo(n.photo)}
                  alt={itemOf(n.item)!.name}
                  fetchPriority="high"
                  draggable={false}
                />
              </div>
            </div>
            <span className="nicho-soleira" aria-hidden="true" />
            <span className="nicho-nome">
              <span>{itemOf(n.item)!.name}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
      <div className="hero-piso">
        <Meandro n={46} />
      </div>
    </section>
  );
}

function Colecoes() {
  const [on, set] = useState(0);
  const ref = useReveal<HTMLDivElement>();
  return (
    <section className="colecoes-indice" aria-labelledby="colecoes-titulo">
      <div className="ci-vao" aria-hidden="true">
        {chapters.map((c, i) => (
          <div
            key={i}
            className={"ci-foto" + (i === on ? " on" : "")}
            style={{ zIndex: i === on ? 2 : 1 }}
          >
            <div className="foto">
              <img src={photo(c.photos[0])} alt="" loading="lazy" />
            </div>
          </div>
        ))}
        <p className="ci-legenda" key={on}>
          {chapters[on].text}
        </p>
      </div>
      <div className="ci-lista" ref={ref}>
        <Linhas id="colecoes-titulo" lines={["Oito coleções,", "uma bancada."]} />
        <ul>
          {cats.map((c, i) => (
            <li
              key={c}
              className="r-sobe"
              style={{ "--i": i } as React.CSSProperties}
            >
              <a
                href={"#colecoes/" + i}
                className={i === on ? "on" : ""}
                onPointerEnter={() => set(i)}
                onFocus={() => set(i)}
              >
                <span className="ci-mini foto arco" aria-hidden="true">
                  <img src={photo(chapters[i].photos[0])} alt="" loading="lazy" />
                </span>
                <span className="ci-nome">{c}</span>
                <ArrowRight className="ci-seta" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Momentos() {
  const [on, set] = useState(0);
  const m = moments[on];
  return (
    <section
      className={"momentos tom-" + m.id + (m.id === "especiais" ? " no-escuro" : "")}
      aria-labelledby="momentos-titulo"
    >
      <Ondas className="m-ondas" />
      <div className="m-texto">
        <Linhas id="momentos-titulo" lines={["Encontre o aroma", "do seu momento"]} />
        <div className="m-opcoes" role="group" aria-label="Escolha um momento">
          {moments.map((x, i) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={i === on}
              onClick={() => set(i)}
            >
              <Olho size={26} className="m-olho" />
              {x.name}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          <span className="m-frase" key={m.id}>
            {m.line}
          </span>
        </p>
        <p className="m-nota">
          Sugestões editoriais de demonstração. Não indicam propriedades das
          fragrâncias.
        </p>
      </div>
      <div className="m-cena" key={m.id}>
        {m.items.map((id, i) => (
          <a
            key={id}
            className={"m-peca p" + i}
            href={"#produto/" + id}
            style={{ "--i": i } as React.CSSProperties}
          >
            <div className="m-vao">
              <div
                className={"foto " + (i === 1 ? "olho" : i === 0 ? "arco" : "")}
                data-foto={id}
              >
                <img src={photo(id)} alt="" />
              </div>
            </div>
            <span>{itemOf(id)!.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

function ConvitePresente() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="convite no-escuro">
      <div className="convite-fotos" aria-hidden="true">
        {["english-pear-presente", "lembrancinhas", "presente"].map((id, i) => (
          <div
            key={id}
            className={"convite-foto c" + i}
            style={{ "--i": i } as React.CSSProperties}
          >
            <div className="foto">
              <img src={photo(id)} alt="" loading="lazy" />
            </div>
          </div>
        ))}
        <svg className="convite-fita" viewBox="0 0 600 420" fill="none">
          <path
            pathLength={1}
            d="M-20 260C90 250 160 120 250 170C340 220 330 330 260 320C190 310 250 170 360 130C450 96 520 190 620 150"
          />
        </svg>
      </div>
      <div className="convite-texto">
        <Linhas lines={["Monte um presente", "peça por peça."]} />
        <Sobe>
          <p>
            Escolha os produtos, a ocasião e o recado. O resumo fica pronto para
            você conversar com o ateliê.
          </p>
          <a className="btn claro" href="#presente">
            <Gift size={19} /> Montar presente
          </a>
        </Sobe>
      </div>
    </section>
  );
}

export function Atelie({ full = false }: { full?: boolean }) {
  return (
    <section className={"atelie" + (full ? " completo" : "")}>
      <Foto
        id="atelie"
        alt="Mesa de exposição com velas, frascos e aromatizadores da Greek HomeDecor, sob o selo do olho grego"
        className="atelie-foto"
        eager={full}
      />
      <div className="atelie-texto">
        <Linhas
          as={full ? "h1" : "h2"}
          lines={["Uma mesa,", "pouca pressa,", "muito cuidado."]}
        />
        <Sobe>
          <p>
            A Greek HomeDecor é um ateliê artesanal de produtos aromáticos em
            Brasília. Entre flores, vidros e cera, as peças são pensadas para
            usar, decorar e presentear.
          </p>
          <p>O atendimento é com hora marcada.</p>
          <a className="elo" href={full ? "#contato" : "#sobre"}>
            {full ? "Falar com o ateliê" : "Conhecer o ateliê"}
          </a>
        </Sobe>
      </div>
      <Foto
        id="colecao-atelie"
        alt="Aromatizadores, velas e esferas de cera dispostos em uma bandeja"
        className="atelie-foto menor"
        forma="reta"
        i={1}
      />
    </section>
  );
}

export function Instante() {
  return (
    <section className="instante">
      <Linhas lines={["O dia a dia do ateliê", "está no Instagram."]} />
      <a className="elo" href={instagram} target="_blank" rel="noreferrer">
        <Instagram size={20} /> @greek_homedecor
      </a>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Assinatura />
      <Colecoes />
      <Momentos />
      <ConvitePresente />
      <Atelie />
      <Faixa />
      <Instante />
    </>
  );
}

/** Abertura: o olho se abre e revela o ateliê. Uma vez por visita. */
export function useAbertura(route: string) {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-abrindo")) return;
    const end = setTimeout(() => root.removeAttribute("data-abrindo"), 2300);
    const skip = () => root.removeAttribute("data-abrindo");
    addEventListener("pointerdown", skip, { once: true });
    addEventListener("keydown", skip, { once: true });
    addEventListener("wheel", skip, { once: true, passive: true });
    return () => {
      clearTimeout(end);
      removeEventListener("pointerdown", skip);
      removeEventListener("keydown", skip);
      removeEventListener("wheel", skip);
    };
  }, [route]);
}
