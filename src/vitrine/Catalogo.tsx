import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Heart, Search, X, ZoomIn } from "lucide-react";
import {
  cats,
  chapters,
  itemOf,
  items,
  normalize,
  photo,
  photosOf,
  scents,
  type Item,
} from "../catalog";
import { Foto, Linhas, Sobe } from "../brand";
import { calm, ease, ms } from "../motion";
import { go, transition } from "../router";
import { favorites, giftStore, toggleFavorite } from "../store";
import { Dialog } from "../ui";

export function Favorito({ id, className = "" }: { id: string; className?: string }) {
  const on = favorites.use().includes(id);
  const ref = useRef<HTMLButtonElement>(null);
  const name = itemOf(id)?.name;
  return (
    <button
      ref={ref}
      type="button"
      className={"favorito redondo " + className}
      data-on={on || undefined}
      aria-label={(on ? "Tirar dos favoritos: " : "Guardar nos favoritos: ") + name}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id);
        if (!on && !calm())
          ref.current
            ?.querySelector("svg")
            ?.animate(
              [
                { transform: "scale(.6)" },
                { transform: "scale(1.25)", offset: 0.5 },
                { transform: "none" },
              ],
              { duration: ms.gesto, easing: ease.toque },
            );
      }}
    >
      <Heart size={21} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

export function Peca({
  item,
  i = 0,
  as: Name = "h3",
}: {
  item: Item;
  i?: number;
  as?: "h2" | "h3";
}) {
  const second = photosOf(item.id)[1];
  return (
    <article
      className="peca"
      data-cartao={item.id}
      style={{ "--i": i } as React.CSSProperties}
    >
      <a href={"#produto/" + item.id}>
        <div className="peca-moldura">
          <div className="foto" data-foto={item.id}>
            <img src={photo(item.id)} alt="" loading="lazy" decoding="async" />
            {second && (
              <img
                className="segunda"
                src={photo(second)}
                alt=""
                loading="lazy"
                decoding="async"
              />
            )}
          </div>
        </div>
        <Name className="peca-nome">{item.name}</Name>
        <p>{scents[item.id] ? "Aroma " + scents[item.id] : item.category}</p>
      </a>
      <Favorito id={item.id} />
    </article>
  );
}

const unaccented = (s: string) => normalize(s.trim());
export default function Catalogo({
  category,
  onlyFavorites = false,
}: {
  category: number | null;
  onlyFavorites?: boolean;
}) {
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const liked = favorites.use();
  const filter = (cat: number | null, fav: boolean, text: string) =>
    items.filter(
      (i) =>
        (cat === null || i.category === cats[cat]) &&
        (!fav || liked.includes(i.id)) &&
        unaccented(i.name + " " + (scents[i.id] || "")).includes(
          unaccented(text),
        ),
    );
  const visible = filter(category, onlyFavorites, query);
  // ao trocar o filtro, cada peça desliza para o novo lugar
  const named = () =>
    document
      .querySelectorAll<HTMLElement>("[data-cartao]")
      .forEach((c) => (c.style.viewTransitionName = "peca-" + c.dataset.cartao));
  const unname = () =>
    document
      .querySelectorAll<HTMLElement>("[data-cartao]")
      .forEach((c) => (c.style.viewTransitionName = ""));
  const choose = (route: string) => {
    if (location.hash === "#" + route) return;
    named();
    go(route);
  };
  const shape = category + "/" + onlyFavorites;
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    named();
    const t = setTimeout(unname, 900);
    return () => {
      clearTimeout(t);
      unname();
    };
  }, [shape]);
  const title = onlyFavorites
    ? ["Seus favoritos"]
    : category === null
      ? ["Catálogo", "do ateliê"]
      : [cats[category]];
  return (
    <section className="catalogo">
      <header className="catalogo-topo">
        <Linhas as="h1" key={title.join()} lines={title} />
        <Sobe key={"s" + shape}>
          <p>
            {onlyFavorites
              ? "Ficam guardados só neste navegador."
              : category === null
                ? "Consulte valores e disponibilidade com o ateliê."
                : chapters[category].text}
          </p>
        </Sobe>
      </header>
      <div className="catalogo-busca">
        <label className="busca">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar pelo nome"
            aria-label="Buscar pelo nome"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {q && (
            <button
              type="button"
              className="redondo"
              aria-label="Limpar busca"
              onClick={() => setQ("")}
            >
              <X size={18} />
            </button>
          )}
        </label>
        <div className="filtros" role="group" aria-label="Filtrar por categoria">
          <button
            type="button"
            aria-pressed={category === null && !onlyFavorites}
            onClick={() => choose("catalogo")}
          >
            Tudo
          </button>
          {cats.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === i}
              onClick={() => choose("catalogo/" + i)}
            >
              {c}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={onlyFavorites}
            onClick={() => choose("catalogo/favoritos")}
          >
            <Heart size={16} fill={onlyFavorites ? "currentColor" : "none"} />
            Favoritos{liked.length > 0 && ` (${liked.length})`}
          </button>
        </div>
      </div>
      <p className="so-leitor" role="status">
        {visible.length} {visible.length === 1 ? "peça" : "peças"}
      </p>
      <div
        className={"pecas" + (visible.length < 4 ? " poucas" : "")}
        data-tour="catalogo"
      >
        {visible.map((item, i) => (
          <Peca key={item.id} item={item} i={i} as="h2" />
        ))}
      </div>
      {!visible.length && (
        <div className="vazio">
          <p>
            {onlyFavorites
              ? "Toque no coração de uma peça para guardá-la aqui."
              : "Nenhuma peça com esse nome por aqui."}
          </p>
          <button
            type="button"
            className="elo"
            onClick={() => {
              setQ("");
              choose("catalogo");
            }}
          >
            Ver todas as peças
          </button>
        </div>
      )}
    </section>
  );
}

const inOrder = items;
export function Produto({ id, ask }: { id: string; ask: (m: string) => void }) {
  const item = itemOf(id);
  const [n, setN] = useState(0);
  const [zoom, setZoom] = useState(false);
  const gift = giftStore.use();
  if (!item)
    return (
      <section className="catalogo vazio-pagina">
        <h1>Esta peça não está no catálogo.</h1>
        <a className="btn" href="#catalogo">
          Ver o catálogo
        </a>
      </section>
    );
  const shots = photosOf(id);
  const at = inOrder.indexOf(item);
  const prev = inOrder[(at + inOrder.length - 1) % inOrder.length],
    next = inOrder[(at + 1) % inOrder.length];
  const related = [
    ...items.filter((i) => i.id !== id && i.category === item.category),
    ...items.filter(
      (i) =>
        i.id !== id &&
        i.category !== item.category &&
        scents[i.id] &&
        scents[i.id] === scents[id],
    ),
    ...items.filter((i) => i.id !== id),
  ]
    .filter((x, i, all) => all.indexOf(x) === i)
    .slice(0, 3);
  const inGift = gift.items.includes(id);
  const show = (i: number) => {
    if (i !== n) void transition("filtro", () => setN(i));
  };
  return (
    <>
      <section className="produto" key={id}>
        <div className="produto-fotos">
          <div className="produto-vao">
            <button
              type="button"
              className="produto-principal"
              onClick={() => setZoom(true)}
              aria-label={"Ampliar fotografia de " + item.name}
            >
              <div className="foto arco" data-foto-principal="">
                <img src={photo(shots[n])} alt={item.name} key={shots[n]} />
              </div>
              <span className="produto-lupa">
                <ZoomIn size={20} />
              </span>
            </button>
          </div>
          {shots.length > 1 && (
            <div className="produto-mini" role="group" aria-label="Fotografias">
              {shots.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={i === n}
                  aria-label={"Fotografia " + (i + 1)}
                  onClick={() => show(i)}
                >
                  <div className="foto arco">
                    <img src={photo(s)} alt="" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="produto-texto">
          <a className="elo" href={"#catalogo/" + cats.indexOf(item.category)}>
            {item.category}
          </a>
          <Linhas as="h1" lines={[item.name]} />
          <Sobe>
            <p className="produto-desc">{item.description}</p>
            {scents[id] && (
              <dl className="produto-dados">
                <dt>Aroma no rótulo</dt>
                <dd>{scents[id]}</dd>
              </dl>
            )}
            <p className="produto-nota">
              Consulte o valor e a disponibilidade com o ateliê.
            </p>
            <div className="produto-acoes">
              <button
                type="button"
                className="btn"
                onClick={() =>
                  ask(
                    "Gostaria de consultar a disponibilidade de " +
                      item.name +
                      ".",
                  )
                }
              >
                Consultar disponibilidade
              </button>
              <button
                type="button"
                className="btn linha"
                onClick={() => {
                  if (!inGift && gift.items.length < 5)
                    giftStore.set({ ...gift, items: [...gift.items, id] });
                  go("presente");
                }}
              >
                {inGift ? "Ver no presente" : "Colocar em um presente"}
              </button>
              <Favorito id={id} className="grande" />
            </div>
          </Sobe>
        </div>
      </section>
      <nav className="vizinhos" aria-label="Outras peças">
        <a href={"#produto/" + prev.id}>
          <small>Anterior</small>
          <span>{prev.name}</span>
        </a>
        <a href={"#produto/" + next.id}>
          <small>Próxima</small>
          <span>{next.name}</span>
        </a>
      </nav>
      <section className="relacionadas" key={"r" + id}>
        <Linhas lines={["Combina na mesma mesa"]} />
        <div className="pecas poucas">
          {related.map((r, i) => (
            <Peca key={r.id} item={r} i={i} />
          ))}
        </div>
      </section>
      {zoom && (
        <Dialog
          title={item.name}
          close={() => setZoom(false)}
          className="ampliada"
        >
          <img src={photo(shots[n])} alt={item.name} />
        </Dialog>
      )}
    </>
  );
}

/** Uma abertura editorial por coleção, com composições que se alternam. */
export function Colecoes({ at }: { at: number | null }) {
  useEffect(() => {
    if (at === null) return;
    const t = setTimeout(
      () =>
        document
          .getElementById("colecao-" + at)
          ?.scrollIntoView({ block: "start" }),
      0,
    );
    return () => clearTimeout(t);
  }, [at]);
  return (
    <section className="colecoes">
      <header className="colecoes-topo">
        <Linhas as="h1" lines={["Coleções"]} />
        <Sobe>
          <p>Oito maneiras de levar o ateliê para casa.</p>
        </Sobe>
        <nav aria-label="Ir para uma coleção">
          {cats.map((c, i) => (
            <a key={c} className="elo" href={"#colecoes/" + i}>
              {c}
            </a>
          ))}
        </nav>
      </header>
      {cats.map((c, i) => (
        <article
          key={c}
          id={"colecao-" + i}
          className={`capitulo f${i % 4} tom${i % 4}` + (i % 4 === 1 ? " no-escuro" : "")}
        >
          <div className="capitulo-fotos">
            {chapters[i].photos.slice(0, 3).map((id, k) => (
              <Foto
                key={id}
                id={id}
                alt={k === 0 ? c : ""}
                className={"cf cf" + k}
                forma={
                  (["arco", "olho", "reta", "arco"] as const)[(i + k) % 4]
                }
                i={k}
              />
            ))}
          </div>
          <div className="capitulo-texto">
            <Linhas lines={[c]} />
            <Sobe>
              <p>{chapters[i].text}</p>
              <a className="elo" href={"#catalogo/" + i}>
                Ver peças
              </a>
            </Sobe>
          </div>
        </article>
      ))}
    </section>
  );
}
