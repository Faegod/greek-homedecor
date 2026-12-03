import { useEffect, useRef, useState } from "react";
import { Heart, Instagram, Menu, MessageCircle, X } from "lucide-react";
import { instagram, itemOf } from "./catalog";
import { Brand, Faixa, Foto, Linhas, Meandro, Olho, Selo, Sobe } from "./brand";
import { favorites } from "./store";
import { Dialog } from "./ui";
import Home, { Atelie, Instante } from "./vitrine/Home";
import Catalogo, { Colecoes, Produto } from "./vitrine/Catalogo";
import Presente from "./vitrine/Presente";

const nav = [
  ["inicio", "Início"],
  ["colecoes", "Coleções"],
  ["catalogo", "Catálogo"],
  ["sobre", "O ateliê"],
  ["contato", "Contato"],
] as const;
export const publicRoutes = [
  "inicio",
  "colecoes",
  "catalogo",
  "produto",
  "presente",
  "sobre",
  "encomendas",
  "galeria",
  "contato",
];
function Contato({ ask, wa }: { ask: (m: string) => void; wa: string }) {
  return (
    <section className="contato">
      <div className="contato-texto">
        <Linhas as="h1" lines={["Vamos", "conversar."]} />
        <Sobe>
          <p>
            Presentes personalizados, kits, lembrancinhas e coleções sazonais
            são combinados direto com o ateliê. O atendimento é em Brasília, com
            hora marcada.
          </p>
          <div className="contato-acoes">
            <a className="btn" href={instagram} target="_blank" rel="noreferrer">
              <Instagram size={20} /> Abrir o Instagram
            </a>
            <button
              type="button"
              className="btn linha"
              onClick={() =>
                ask("Gostaria de conversar sobre uma encomenda.")
              }
            >
              <MessageCircle size={20} /> WhatsApp
            </button>
          </div>
          {!wa && (
            <p className="contato-nota">
              O número de WhatsApp do ateliê será incluído em breve. Por
              enquanto, o Instagram é o melhor caminho.
            </p>
          )}
          <a className="elo" href="#presente">
            Montar um presente antes de conversar
          </a>
        </Sobe>
      </div>
      <div className="contato-fotos">
        <Foto
          id="english-pear-presente"
          alt="Caixa de presente da linha English Pear, com flores"
          className="cfa"
          eager
        />
        <Foto id="presente" alt="Presente embalado com cartão do ateliê" className="cfb" forma="olho" i={1} />
      </div>
    </section>
  );
}
function Galeria() {
  const ids = [
    "mystic",
    "kit-natal",
    "wax-melts-detalhe",
    "english-pear-kit",
    "vela-aromatica",
    "natal",
    "amor-delicado",
    "lembrancinhas",
    "colecao-atelie",
  ];
  return (
    <section className="galeria">
      <Linhas as="h1" lines={["Detalhes", "do ateliê"]} />
      <div className="galeria-grade">
        {ids.map((id, i) => {
          const item = itemOf(id);
          const img = (
            <Foto
              id={id}
              alt={item?.name || "Fotografia do ateliê"}
              forma={(["arco", "reta", "olho"] as const)[i % 3]}
              i={i % 3}
            />
          );
          return item ? (
            <a key={id} href={"#produto/" + id} className={"g" + i}>
              {img}
            </a>
          ) : (
            <div key={id} className={"g" + i}>
              {img}
            </div>
          );
        })}
      </div>
    </section>
  );
}
export default function Public({ route }: { route: string }) {
  const [menu, setMenu] = useState(false),
    [contact, setContact] = useState(""),
    [wa, setWa] = useState(""),
    [solid, setSolid] = useState(false);
  const liked = favorites.use().length;
  const head = useRef<HTMLElement>(null);
  const [page, sub] = route.split("/");
  const index = /^[0-7]$/.test(sub ?? "") ? Number(sub) : null;
  useEffect(() => {
    setMenu(false);
    setContact("");
    const p = page === "produto" ? itemOf(sub)?.name : null;
    const label = nav.find(([id]) => id === page)?.[1];
    document.title =
      [p || (page === "inicio" ? "" : label), "Greek HomeDecor"]
        .filter(Boolean)
        .join(" · ") + (page === "inicio" ? " · Ateliê de aromas" : "");
  }, [route]);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      setSolid(scrollY > 24);
      const down = scrollY > last + 4 && scrollY > 240,
        up = scrollY < last - 4;
      if (down) head.current?.setAttribute("data-some", "");
      else if (up || scrollY < 240) head.current?.removeAttribute("data-some");
      last = scrollY;
    };
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      head.current?.querySelector<HTMLElement>(".cab-menu")?.focus();
    };
    document
      .querySelector<HTMLElement>("#menu a")
      ?.focus({ preventScroll: true });
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      removeEventListener("keydown", esc);
    };
  }, [menu]);
  useEffect(() => {
    fetch(import.meta.env.BASE_URL + "contato.json")
      .then((r) => r.json())
      .then((x) => {
        if (/^\d{10,15}$/.test(x.whatsapp)) setWa(x.whatsapp);
      })
      .catch(() => {});
  }, []);
  const links = nav.map(([id, label]) => (
    <a
      key={id}
      href={"#" + id}
      aria-current={
        page === id ||
        (id === "catalogo" && page === "produto") ||
        (id === "contato" && page === "encomendas")
          ? "page"
          : undefined
      }
      onClick={() => setMenu(false)}
    >
      {label}
    </a>
  ));
  return (
    <div className="vitrine">
      <button
        type="button"
        className="pular"
        onClick={() => document.querySelector<HTMLElement>("main")?.focus()}
      >
        Ir para o conteúdo
      </button>
      <header
        ref={head}
        className={
          "cabecalho" + (solid || menu ? " solido" : "") + (menu ? " no-escuro" : "")
        }
      >
        <Brand />
        <nav className="cab-nav" aria-label="Principal">
          {links}
        </nav>
        <div className="cab-fim">
          <a
            className="redondo cab-fav"
            href="#catalogo/favoritos"
            aria-label={"Favoritos" + (liked ? ": " + liked : "")}
          >
            <Heart size={21} fill={liked ? "currentColor" : "none"} />
            {liked > 0 && <b key={liked}>{liked}</b>}
          </a>
          <a className="cab-atelie" href="#atelie">
            Meu Ateliê <small>demonstração</small>
          </a>
          <button
            type="button"
            className="redondo cab-menu"
            aria-label={menu ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menu}
            aria-controls="menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div id="menu" className={"menu no-escuro" + (menu ? " aberto" : "")} inert={!menu}>
        <Olho size={420} className="menu-olho" />
        <nav aria-label="Menu">
          {links}
          <a href="#presente" onClick={() => setMenu(false)}>
            Monte um presente
          </a>
          <a href="#atelie" className="menu-atelie" onClick={() => setMenu(false)}>
            Meu Ateliê <small>demonstração</small>
          </a>
        </nav>
      </div>
      <main tabIndex={-1} inert={menu}>
        {page === "inicio" && <Home />}
        {page === "colecoes" && <Colecoes at={index} />}
        {page === "catalogo" && (
          <Catalogo category={index} onlyFavorites={sub === "favoritos"} />
        )}
        {page === "produto" && <Produto key={sub} id={sub} ask={setContact} />}
        {page === "presente" && <Presente ask={setContact} />}
        {page === "sobre" && (
          <>
            <Atelie full />
            <Faixa />
            <Instante />
          </>
        )}
        {(page === "contato" || page === "encomendas") && (
          <Contato ask={setContact} wa={wa} />
        )}
        {page === "galeria" && <Galeria />}
      </main>
      <footer className="rodape no-escuro" inert={menu}>
        <Meandro n={46} className="rodape-meandro" />
        <div className="rodape-corpo">
          <Selo size={112} />
          <p className="rodape-nome">Greek HomeDecor</p>
          <nav aria-label="Rodapé">
            <a href="#colecoes">Coleções</a>
            <a href="#catalogo">Catálogo</a>
            <a href="#presente">Monte seu presente</a>
            <a href="#galeria">Galeria</a>
            <a href="#sobre">O ateliê</a>
            <a href="#contato">Contato</a>
          </nav>
          <p>
            Brasília, DF
            <br />
            Atendimento com hora marcada
            <br />
            <a className="elo" href={instagram} target="_blank" rel="noreferrer">
              @greek_homedecor
            </a>
          </p>
        </div>
      </footer>
      {contact && (
        <Dialog title="Converse com o ateliê" close={() => setContact("")}>
          <p className="contato-recado">
            {contact === "Gostaria de conversar sobre uma encomenda."
              ? "Para combinar sua encomenda ou agendar uma visita, fale com a Greek HomeDecor."
              : contact}
          </p>
          <div className="contato-acoes">
            <a className="btn" href={instagram} target="_blank" rel="noreferrer">
              <Instagram size={20} /> Abrir o Instagram
            </a>
            {wa && (
              <a
                className="btn linha"
                href={
                  "https://wa.me/" + wa + "?text=" + encodeURIComponent(contact)
                }
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={20} /> Conversar pelo WhatsApp
              </a>
            )}
          </div>
          <p className="contato-nota">
            {wa
              ? "A mensagem só é enviada por você, no aplicativo."
              : "O número de WhatsApp do ateliê será incluído em breve. Nada é enviado automaticamente."}
          </p>
        </Dialog>
      )}
    </div>
  );
}
