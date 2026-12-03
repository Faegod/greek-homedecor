import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bookmark,
  Check,
  ChevronRight,
  Copy,
  Flame,
  Hammer,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingBasket,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cats, normalize, picture } from "../catalog";
import { Olho } from "../brand";
import { Retrato, Texto, plural, type Save } from "../forms";
import { storageProblem } from "../store";
import {
  age,
  br,
  forgotten,
  fromBackup,
  kindOf,
  level,
  maxUnits,
  money,
  num,
  parseNum,
  priceFor,
  status,
  toBackup,
  toBuy,
  today,
  total,
  type Kind,
  type Material,
  type Movement,
  type Product,
  type State,
} from "../stock";
import { seed } from "../seed";
import { startTour, tourEvent } from "../tour";
import { DesenhoMaterial, Nivel, VelaIdade } from "./desenhos";

export type Painel = {
  s: State;
  save: Save;
  say: (m: string) => void;
  invoke: (kind: string, id?: string, quantity?: number) => void;
  show: (id: string) => void;
  goto: (section: string) => void;
};
export const actions = [
  ["product", "Cadastrei uma peça", Plus],
  ["sell", "Vendi uma peça", ShoppingBag],
  ["reserve", "Reservei uma peça", Bookmark],
  ["buy", "Comprei material", ShoppingBasket],
  ["produce", "Fabriquei novas peças", Hammer],
] as const;
export const kinds: Record<Kind, [string, typeof Plus]> = {
  venda: ["Vendas", ShoppingBag],
  reserva: ["Reservas", Bookmark],
  compra: ["Compras", ShoppingBasket],
  fabricacao: ["Fabricação", Hammer],
  consumo: ["Consumo", Flame],
  ajuste: ["Ajustes", SlidersHorizontal],
  cadastro: ["Cadastros", Pencil],
};
const sum = <T,>(list: T[], f: (x: T) => number) =>
  list.reduce((a, x) => a + f(x), 0);
const free = (p: Product) => total(p, "free");
const held = (p: Product) => total(p, "held");
const since = (days: number) => today(days - 1);
/** Número que dá um pulinho quando muda. */
function Conta({ children }: { children: string | number }) {
  return (
    <b className="conta" key={children}>
      {children}
    </b>
  );
}
function Titulo({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="sec-topo">
      <h1>{children}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}
function Busca({
  q,
  set,
  label,
}: {
  q: string;
  set: (v: string) => void;
  label: string;
}) {
  return (
    <label className="busca">
      <Search size={21} aria-hidden="true" />
      <input
        type="search"
        placeholder={label}
        aria-label={label}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {q && (
        <button
          type="button"
          className="redondo"
          aria-label="Limpar busca"
          onClick={() => set("")}
        >
          <X size={18} />
        </button>
      )}
    </label>
  );
}
function Vazio({ children }: { children: ReactNode }) {
  return (
    <div className="p-vazio">
      <Olho size={54} />
      <div>{children}</div>
    </div>
  );
}
const found = (name: string, q: string) =>
  normalize(name).includes(normalize(q.trim()));

/* ───────── início ───────── */
export function Resumo(c: Painel) {
  const { s, invoke, goto } = c;
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Bom dia." : hour < 18 ? "Boa tarde." : "Boa noite.";
  const ready = sum(s.products, (p) => free(p) + held(p)),
    reserved = sum(s.products, held);
  const buying = toBuy(s),
    old = forgotten(s);
  const oldPieces = sum(old, (o) => o.lot.free);
  const month = s.sales.filter((v) => v.date >= since(30));
  const attention = [
    buying.length > 0 && {
      key: "compras",
      to: "compras",
      n: buying.length,
      text: buying.length === 1 ? "material para comprar" : "materiais para comprar",
      names: buying.map((b) => b.m.name),
      icon: <ShoppingBasket />,
    },
    oldPieces > 0 && {
      key: "parado",
      to: "parado",
      n: oldPieces,
      text: `${oldPieces === 1 ? "peça parada" : "peças paradas"} há mais de ${s.settings.oldDays} dias`,
      names: [...new Set(old.map((o) => o.p.name))],
      icon: <Flame />,
    },
    reserved > 0 && {
      key: "reservas",
      to: "pecas/reservadas",
      n: reserved,
      text: reserved === 1 ? "peça reservada" : "peças reservadas",
      names: s.products.filter((p) => held(p) > 0).map((p) => p.name),
      icon: <Bookmark />,
    },
  ].filter((x) => !!x);
  return (
    <>
      <Titulo sub={storageProblem() || "O que aconteceu no ateliê?"}>
        {hello}
      </Titulo>
      <div className="atalhos">
        {actions.map(([id, title, Icon]) => (
          <button key={id} type="button" className={"atalho a-" + id} onClick={() => invoke(id)}>
            <Icon aria-hidden="true" />
            <span>{title}</span>
          </button>
        ))}
        <button type="button" className="atalho a-ver" onClick={() => goto("pecas")}>
          <Package aria-hidden="true" />
          <span>Ver meu estoque</span>
        </button>
      </div>
      <div className="resumo-grade">
        <section className="atencao">
          <h2>Merece atenção</h2>
          {attention.length ? (
            <ul>
              {attention.map((a) => (
                <li key={a.key}>
                  <button type="button" onClick={() => goto(a.to)}>
                    {a.icon}
                    <Conta>{num(a.n)}</Conta>
                    <span>
                      {a.text}
                      <small>
                        {a.names.slice(0, 3).join(", ")}
                        {a.names.length > 3 && " e mais"}
                      </small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio>Tudo em dia por aqui.</Vazio>
          )}
        </section>
        <section className="prontas">
          <h2>Peças prontas</h2>
          <p className="prontas-n">
            <Conta>{num(ready)}</Conta>
            <span>
              {num(ready - reserved)} livres para vender
              <br />
              {num(reserved)} reservadas
            </span>
          </p>
          <div className="prontas-fotos" aria-hidden="true">
            {s.products
              .filter((p) => free(p) > 0 && p.image)
              .slice(0, 6)
              .map((p) => (
                <img key={p.id} src={picture(p.image)} alt="" />
              ))}
          </div>
        </section>
      </div>
      <section className="dinheiro" aria-label="Dinheiro do ateliê">
        <h2>O dinheiro do ateliê</h2>
        <dl>
          <div className="d-custo">
            <dt>Já gasto nas peças prontas</dt>
            <dd>{money(sum(s.products, (p) => (free(p) + held(p)) * p.cost))}</dd>
            <dd className="d-nota">
              Custo estimado para fazer o que está guardado.
            </dd>
          </div>
          <div className="d-pode">
            <dt>Pode entrar se vender</dt>
            <dd>{money(sum(s.products, (p) => free(p) * p.price))}</dd>
            <dd className="d-nota">
              Preço das peças livres. Ainda não é dinheiro seu.
            </dd>
          </div>
          <div className="d-entrou">
            <dt>Entrou de verdade</dt>
            <dd>{money(sum(month, (v) => v.total))}</dd>
            <dd className="d-nota">
              Vendas registradas nos últimos 30 dias.{" "}
              <button type="button" className="elo" onClick={() => goto("vendas")}>
                Ver vendas
              </button>
            </dd>
          </div>
        </dl>
      </section>
      <section className="ultimas">
        <h2>Últimas movimentações</h2>
        <Linha list={s.history.slice(0, 5)} s={s} />
        <button type="button" className="elo" onClick={() => goto("historico")}>
          Ver tudo o que aconteceu
        </button>
      </section>
    </>
  );
}

/* ───────── peças ───────── */
export function Pecas(c: Painel & { only?: string }) {
  const { s, invoke, show } = c;
  const [q, setQ] = useState("");
  const [f, setF] = useState(c.only === "reservadas" ? "reservadas" : "");
  const [cat, setCat] = useState("");
  const used = cats.filter((x) => s.products.some((p) => p.category === x));
  const list = s.products.filter(
    (p) =>
      found(p.name + " " + p.scent, q) &&
      (!cat || p.category === cat) &&
      (f === "acabando"
        ? free(p) <= 2
        : f === "reservadas"
          ? held(p) > 0
          : true),
  );
  let tourSell = false,
    tourPiece = false;
  return (
    <>
      <Titulo>Peças prontas</Titulo>
      <div className="barra-acoes">
        <Busca q={q} set={setQ} label="Buscar peça" />
        <button type="button" className="btn" onClick={() => invoke("product")}>
          <Plus size={20} /> Cadastrar peça
        </button>
      </div>
      <div className="chips rolar" role="group" aria-label="Mostrar">
        {[
          ["", "Todas"],
          ["acabando", "Poucas unidades"],
          ["reservadas", "Reservadas"],
        ].map(([id, l]) => (
          <button
            key={id}
            type="button"
            aria-pressed={f === id}
            onClick={() => setF(id)}
          >
            {l}
          </button>
        ))}
        <select
          className={cat ? "on" : ""}
          aria-label="Tipo de peça"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
        >
          <option value="">Todos os tipos</option>
          {used.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <ul className="estoque">
        {list.map((p) => {
          const n = free(p),
            h = held(p);
          const firstSell = n > 0 && !tourSell;
          if (firstSell) tourSell = true;
          const firstPiece = !tourPiece;
          tourPiece = true;
          return (
            <li key={p.id}>
              <button
                type="button"
                className="estoque-foto"
                data-tour={firstPiece ? "peca" : undefined}
                onClick={() => {
                  show(p.id);
                  tourEvent("abriu-peca");
                }}
              >
                <Retrato x={p} size={300} />
                <strong>{p.name}</strong>
              </button>
              <p className={"estoque-n" + (n === 0 ? " zero" : n <= 2 ? " pouco" : "")}>
                <Conta>{num(n)}</Conta>
                <span>
                  {n === 0 ? "acabou" : n === 1 ? "disponível" : "disponíveis"}
                  {h > 0 && <small>e {plural(h, "reservada", "reservadas")}</small>}
                </span>
              </p>
              <div className="estoque-botoes">
                <button
                  type="button"
                  className="btn"
                  data-tour={firstSell ? "vender" : undefined}
                  disabled={!n}
                  onClick={() => invoke("sell", p.id)}
                  aria-label={"Vendi: " + p.name}
                >
                  Vendi
                </button>
                <button
                  type="button"
                  className="btn linha"
                  disabled={!n}
                  onClick={() => invoke("reserve", p.id)}
                  aria-label={"Reservar: " + p.name}
                >
                  Reservar
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && (
        <Vazio>
          <p>Nenhuma peça encontrada.</p>
          <button
            type="button"
            className="elo"
            onClick={() => {
              setQ("");
              setF("");
              setCat("");
            }}
          >
            Mostrar todas
          </button>
        </Vazio>
      )}
    </>
  );
}
export function FichaPeca({ p, c }: { p: Product; c: Painel }) {
  const { s, invoke } = c;
  const n = free(p),
    h = held(p);
  const oldest = p.lots.reduce((a, l) => (l.date < a ? l.date : a), today());
  const moves = s.history.filter((m) => m.productId === p.id).slice(0, 6);
  const act = (k: string, label: string, off = false, cls = "linha") => (
    <button
      type="button"
      className={"btn " + cls}
      disabled={off}
      onClick={() => invoke(k, p.id)}
    >
      {label}
    </button>
  );
  return (
    <div className="ficha">
      <div className="ficha-topo">
        <Retrato x={p} size={170} />
        <div>
          <p className="ficha-n">
            <Conta>{num(n)}</Conta> {n === 1 ? "disponível" : "disponíveis"}
          </p>
          {h > 0 && <p>{plural(h, "reservada", "reservadas")}</p>}
          <p className="nota">
            {p.category}
            {p.scent && <> · {p.scent}</>}
          </p>
        </div>
      </div>
      <div className="ficha-acoes">
        {act("sell", "Vendi", !n, "")}
        {act("reserve", "Reservar", !n)}
        {h > 0 && (
          <>
            {act("soldHeld", "Vendi a reservada")}
            {act("release", "Liberar reserva")}
          </>
        )}
        {act("produce", "Fabricar mais")}
      </div>
      <dl className="dados">
        <div>
          <dt>Preço de venda</dt>
          <dd>{money(p.price)}</dd>
        </div>
        <div>
          <dt>Custo estimado</dt>
          <dd>{money(p.cost)}</dd>
        </div>
        <div>
          <dt>Fabricação</dt>
          <dd>{br(p.date)}</dd>
        </div>
        {n + h > 0 && (
          <div>
            <dt>Peça mais antiga</dt>
            <dd>{plural(age(oldest), "dia", "dias")}</dd>
          </div>
        )}
      </dl>
      {p.notes && <p className="ficha-obs">{p.notes}</p>}
      <div className="ficha-acoes menores">
        {act("editProduct", "Editar")}
        {act("recipe", "Receita")}
        {act("adjustProduct", "Corrigir estoque")}
        {act("remove", "Excluir", false, "linha texto-perigo")}
      </div>
      {moves.length > 0 && (
        <>
          <h3>O que aconteceu com esta peça</h3>
          <Linha list={moves} s={s} short />
        </>
      )}
    </div>
  );
}

/* ───────── dinheiro parado ───────── */
export function Parado(c: Painel) {
  const { s, save, show, invoke } = c;
  const [order, setOrder] = useState("antigas");
  const limit = s.settings.oldDays;
  const list = forgotten(s);
  if (order === "valor")
    list.sort((a, b) => b.lot.free * b.p.cost - a.lot.free * a.p.cost);
  const days = (n: number) =>
    void save((st) => {
      st.settings.oldDays = n;
    }, `Mostrando peças com mais de ${n} dias.`).catch((e: Error) =>
      c.say(e.message),
    );
  return (
    <>
      <Titulo sub="Peças que você já pagou para fazer e ainda não vendeu.">
        Dinheiro parado
      </Titulo>
      <div className="parado-topo">
        <p>
          <span>Guardado em peças antigas</span>
          <strong>{money(sum(list, (o) => o.lot.free * o.p.cost))}</strong>
          <small>custo estimado</small>
        </p>
        <p>
          <span>Se vender todas</span>
          <strong>{money(sum(list, (o) => o.lot.free * o.p.price))}</strong>
          <small>valor possível, ainda não recebido</small>
        </p>
      </div>
      <div className="parado-filtros">
        <div>
          <span id="p-dias">Paradas há mais de</span>
          <div className="chips" role="group" aria-labelledby="p-dias">
            {[15, 30, 60, 90].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={limit === n}
                onClick={() => days(n)}
              >
                {n} dias
              </button>
            ))}
          </div>
        </div>
        <div>
          <span id="p-ordem">Mostrar primeiro</span>
          <div className="chips" role="group" aria-labelledby="p-ordem">
            <button type="button" aria-pressed={order === "antigas"} onClick={() => setOrder("antigas")}>
              As mais antigas
            </button>
            <button type="button" aria-pressed={order === "valor"} onClick={() => setOrder("valor")}>
              As mais caras de fazer
            </button>
          </div>
        </div>
      </div>
      <ul className="parado">
        {list.map(({ p, lot, days: d }, i) => (
          <li key={p.id + lot.date + i}>
            <button
              type="button"
              className="parado-peca"
              data-tour={i === 0 ? "parado" : undefined}
              onClick={() => {
                show(p.id);
                tourEvent("abriu-parado");
              }}
            >
              <VelaIdade days={d} limit={limit} />
              <Retrato x={p} size={76} />
              <span className="parado-nome">
                {p.name}
                <small>{plural(lot.free, "peça", "peças")}</small>
              </span>
              <span className="parado-dias">
                <b>{num(d)}</b> dias
              </span>
              <span className="parado-valor">
                {money(lot.free * p.cost)}
                <small>pode virar {money(lot.free * p.price)}</small>
              </span>
            </button>
            <button type="button" className="btn linha" onClick={() => invoke("sell", p.id)} aria-label={"Vendi: " + p.name}>
              Vendi
            </button>
          </li>
        ))}
      </ul>
      {!list.length && (
        <Vazio>Nenhuma peça parada há mais de {limit} dias.</Vazio>
      )}
      <p className="nota">
        Os limites de dias são uma referência da demonstração. Escolha o que faz
        sentido para o ateliê.
      </p>
    </>
  );
}

/* ───────── materiais ───────── */
const filters = [
  ["", "Todos"],
  ["0", "Precisa comprar"],
  ["1", "Próximo de acabar"],
  ["2", "Estoque suficiente"],
] as const;
export function Materiais(c: Painel) {
  const { s, invoke, show } = c;
  const [q, setQ] = useState("");
  const [f, setF] = useState("");
  const list = s.materials
    .filter((m) => found(m.name + " " + m.category, q) && (!f || level(m) === +f))
    .sort((a, b) => level(a) - level(b));
  return (
    <>
      <Titulo>Materiais</Titulo>
      <div className="barra-acoes">
        <Busca q={q} set={setQ} label="Buscar material" />
        <button type="button" className="btn" onClick={() => invoke("buy")}>
          <ShoppingBasket size={20} /> Comprei material
        </button>
        <button type="button" className="btn linha" onClick={() => invoke("material")}>
          <Plus size={20} /> Novo material
        </button>
      </div>
      <div className="chips rolar" role="group" aria-label="Mostrar">
        {filters.map(([id, l]) => {
          const n = s.materials.filter((m) => !id || level(m) === +id).length;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={f === id}
              data-tour={id === "0" ? "precisa" : undefined}
              onClick={() => {
                setF(id);
                if (id === "0") tourEvent("filtrou");
              }}
            >
              {l} <i>{n}</i>
            </button>
          );
        })}
      </div>
      <ul className="materiais">
        {list.map((m) => (
          <li key={m.id}>
            <button type="button" className="material" onClick={() => show(m.id)}>
              <Retrato x={m} size={62} />
              <span className="material-nome">
                {m.name}
                <small className={"sinal l" + level(m)}>{status(m)}</small>
              </span>
              <span className="material-n">
                <Conta>{num(m.qty)}</Conta> {m.unit}
                <small>
                  mínimo {num(m.min)} {m.unit}
                </small>
              </span>
              <Nivel qty={m.qty} min={m.min} level={level(m)} />
            </button>
          </li>
        ))}
      </ul>
      {!list.length && (
        <Vazio>
          {f === "0" && !q
            ? "Nada para comprar agora."
            : "Nenhum material encontrado."}
        </Vazio>
      )}
    </>
  );
}
export function FichaMaterial({ m, c }: { m: Material; c: Painel }) {
  const { s, invoke } = c;
  const moves = s.history.filter((h) => h.materialId === m.id).slice(0, 8);
  const act = (k: string, label: string, cls = "linha") => (
    <button type="button" className={"btn " + cls} onClick={() => invoke(k, m.id)}>
      {label}
    </button>
  );
  return (
    <div className="ficha">
      <div className="ficha-topo">
        <Retrato x={m} size={130} />
        <div>
          <p className="ficha-n">
            <Conta>{num(m.qty)}</Conta> {m.unit}
          </p>
          <p className={"sinal l" + level(m)}>{status(m)}</p>
          <p className="nota">
            {m.category} · avisar em {num(m.min)} {m.unit}
          </p>
        </div>
      </div>
      <div className="ficha-acoes">
        {act("buy", "Comprei", "")}
        {act("consume", "Usei")}
        {!s.shopping.includes(m.id) && m.qty > m.min && act("shop", "Pôr na lista")}
      </div>
      <dl className="dados">
        <div>
          <dt>Custo por {m.unit}</dt>
          <dd>{money(m.cost)}</dd>
        </div>
        <div>
          <dt>Valor guardado</dt>
          <dd>{money(m.cost * m.qty)}</dd>
        </div>
        <div>
          <dt>Fornecedor</dt>
          <dd>{m.supplier || "Sem registro"}</dd>
        </div>
        <div>
          <dt>Última compra</dt>
          <dd>{br(m.date)}</dd>
        </div>
      </dl>
      {m.notes && <p className="ficha-obs">{m.notes}</p>}
      <div className="ficha-acoes menores">
        {act("editMaterial", "Editar")}
        {act("adjust", "Corrigir quantidade")}
      </div>
      <h3>O que aconteceu com este material</h3>
      {moves.length ? (
        <Linha list={moves} s={s} short />
      ) : (
        <p>Nenhuma movimentação registrada ainda.</p>
      )}
    </div>
  );
}

/* ───────── lista de compras ───────── */
export function Compras(c: Painel) {
  const { s, invoke, save, say } = c;
  const list = toBuy(s);
  const [text, setText] = useState("");
  const full = list
    .map(({ m, need }) => `${m.name}: ${num(need)} ${m.unit}`)
    .join("\n");
  return (
    <>
      <Titulo sub="Entra sozinho o que chegou no mínimo. Toque no círculo quando comprar.">
        Lista de compras
      </Titulo>
      <ul className="compras">
        {list.map(({ m, need, manual }) => (
          <li key={m.id}>
            <button
              type="button"
              className="compras-marcar"
              onClick={() => invoke("buy", m.id, need)}
              aria-label={"Comprei " + m.name}
            >
              <Check aria-hidden="true" />
            </button>
            <DesenhoMaterial name={m.name} size={38} />
            <span className="compras-nome">
              {m.name}
              <small>
                tem {num(m.qty)} {m.unit}
                {manual && " · incluído por você"}
              </small>
            </span>
            <span className="compras-n">
              {num(need)} {m.unit}
              <small>cerca de {money(need * m.cost)}</small>
            </span>
            {manual && (
              <button
                type="button"
                className="redondo"
                aria-label={"Tirar " + m.name + " da lista"}
                onClick={() =>
                  void save((st) => {
                    st.shopping = st.shopping.filter((x) => x !== m.id);
                    delete st.wish[m.id];
                  }, `${m.name} saiu da lista.`).catch((e: Error) =>
                    say(e.message),
                  )
                }
              >
                <X size={20} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!list.length && <Vazio>Lista em dia. Nada para comprar agora.</Vazio>}
      {list.length > 0 && (
        <p className="soma">
          Compra estimada <strong>{money(sum(list, (x) => x.need * x.m.cost))}</strong>
        </p>
      )}
      <div className="barra-acoes fim">
        <button type="button" className="btn linha" onClick={() => invoke("shop")}>
          <Plus size={20} /> Pôr outro material
        </button>
        <button
          type="button"
          className="btn linha"
          disabled={!list.length}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(full);
              say("Lista copiada. É só colar onde quiser.");
            } catch {
              setText(full);
            }
          }}
        >
          <Copy size={20} /> Copiar lista
        </button>
      </div>
      {text && (
        <label className="campo">
          <span>Selecione e copie</span>
          <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  );
}

/* ───────── receitas ───────── */
export function Receitas(c: Painel) {
  const { s, invoke } = c;
  const list = s.products.filter((p) => s.recipes[p.id]?.length);
  let first = true;
  return (
    <>
      <Titulo sub="O que vai em cada peça, e quantas dá para fazer com o que você tem.">
        Receitas
      </Titulo>
      <ul className="receitas">
        {list.map((p) => {
          const max = maxUnits(s, p.id);
          const mark = max > 0 && first;
          if (mark) first = false;
          return (
            <li key={p.id}>
              <Retrato x={p} size={120} />
              <div className="receita-texto">
                <strong>{p.name}</strong>
                <p className={max ? "" : "sinal l0"}>
                  {max ? (
                    <>
                      dá para fazer <b>{num(max)}</b>
                    </>
                  ) : (
                    "falta material"
                  )}
                </p>
                <div className="receita-mats">
                  {s.recipes[p.id].map((i) => {
                    const m = s.materials.find((x) => x.id === i.id);
                    return m ? (
                      <span key={i.id} title={m.name}>
                        <DesenhoMaterial name={m.name} size={26} />
                        {num(i.qty)} {i.unit}
                      </span>
                    ) : null;
                  })}
                </div>
                <div className="receita-botoes">
                  <button
                    type="button"
                    className="btn"
                    data-tour={mark ? "fabricar" : undefined}
                    onClick={() => invoke("produce", p.id)}
                    aria-label={"Fabricar " + p.name}
                  >
                    <Hammer size={20} /> Fabricar
                  </button>
                  <button
                    type="button"
                    className="elo"
                    onClick={() => invoke("recipe", p.id)}
                    aria-label={"Ver receita de " + p.name}
                  >
                    Ver receita
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && <Vazio>Nenhuma receita cadastrada ainda.</Vazio>}
      <div className="barra-acoes fim">
        <button type="button" className="btn linha" onClick={() => invoke("recipe")}>
          <Plus size={20} /> Cadastrar receita
        </button>
      </div>
      <p className="nota">
        Receitas fictícias, só para demonstrar o sistema. Não são instruções de
        fabricação.
      </p>
    </>
  );
}

/* ───────── vendas ───────── */
export function Vendas(c: Painel) {
  const { s, invoke } = c;
  const [days, setDays] = useState(30);
  const list = s.sales
    .filter((v) => !days || v.date >= since(days))
    .sort((a, b) => b.date.localeCompare(a.date));
  const got = sum(list, (v) => v.total),
    cost = sum(list, (v) => v.cost);
  const groups = new Map<string, typeof list>();
  for (const v of list) groups.set(v.date, [...(groups.get(v.date) || []), v]);
  const image = (id: string) => s.products.find((p) => p.id === id);
  return (
    <>
      <Titulo>Vendas</Titulo>
      <div className="barra-acoes">
        <button type="button" className="btn" onClick={() => invoke("sell")}>
          <ShoppingBag size={20} /> Vendi uma peça
        </button>
        <div className="chips" role="group" aria-label="Período">
          {[
            [7, "7 dias"],
            [30, "30 dias"],
            [0, "Tudo"],
          ].map(([n, l]) => (
            <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n as number)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="parado-topo">
        <p>
          <span>Entrou</span>
          <strong>{money(got)}</strong>
          <small>{plural(sum(list, (v) => v.qty), "peça vendida", "peças vendidas")}</small>
        </p>
        <p>
          <span>Custou para fazer</span>
          <strong>{money(cost)}</strong>
          <small>estimativa</small>
        </p>
        <p>
          <span>Diferença</span>
          <strong>{money(got - cost)}</strong>
          <small>não desconta outras despesas</small>
        </p>
      </div>
      <div className="dias">
        {[...groups].map(([date, vs]) => (
          <section key={date}>
            <h2>{dayName(date)}</h2>
            <ul className="vendas">
              {vs.map((v) => {
                const p = image(v.productId);
                return (
                  <li key={v.id}>
                    {p ? (
                      <Retrato x={p} size={52} />
                    ) : (
                      <span className="retrato" style={{ width: 52, height: 60 }}>
                        <Package size={22} aria-hidden="true" />
                      </span>
                    )}
                    <span>
                      {v.name}
                      <small>
                        {plural(v.qty, "peça", "peças")}
                        {v.note && " · " + v.note}
                      </small>
                    </span>
                    <b>{money(v.total)}</b>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {!list.length && <Vazio>Nenhuma venda registrada neste período.</Vazio>}
    </>
  );
}

/* ───────── calculadora ───────── */
export function Preco(c: Painel) {
  const { s } = c;
  const [f, put] = useState({ mat: "12,00", emb: "3,00", out: "1,50", work: "10,00", pct: "40" });
  const [mode, setMode] = useState<"margem" | "acrescimo">("margem");
  const set = (k: keyof typeof f) => (v: string) => put((x) => ({ ...x, [k]: v }));
  const n = (v: string) => (v.trim() ? parseNum(v) : 0);
  const parts: [string, number, string][] = [
    ["Materiais", n(f.mat), "pm"],
    ["Embalagem", n(f.emb), "pe"],
    ["Outros", n(f.out), "po"],
    ["Seu trabalho", n(f.work), "pt"],
  ];
  const cost = sum(parts, (p) => p[1]);
  let r: ReturnType<typeof priceFor> | null = null,
    problem = "";
  try {
    if (parts.some((p) => !(p[1] >= 0))) throw Error("Confira os custos informados.");
    r = priceFor(cost, n(f.pct), mode);
  } catch (e) {
    problem = e instanceof Error ? e.message : "";
  }
  const pct = (v: number) => num(Math.round(v * 10) / 10) + "%";
  return (
    <>
      <Titulo sub="Quanto cobrar por uma peça. Nada aqui é guardado.">
        Calculadora de preço
      </Titulo>
      <div className="preco">
        <div className="preco-campos">
          <label className="campo">
            <span>Começar de uma peça (opcional)</span>
            <select
              value=""
              onChange={(e) => {
                const p = s.products.find((x) => x.id === e.target.value);
                if (p)
                  put((x) => ({
                    ...x,
                    mat: p.cost.toFixed(2).replace(".", ","),
                    emb: "0,00",
                    out: "0,00",
                  }));
              }}
            >
              <option value="">Usar o custo de…</option>
              {s.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div className="duas">
            <Texto label="Materiais" money value={f.mat} set={set("mat")} />
            <Texto label="Embalagem" money value={f.emb} set={set("emb")} />
            <Texto label="Outros custos" money value={f.out} set={set("out")} />
            <Texto label="Seu trabalho" money value={f.work} set={set("work")} />
          </div>
          <div className="campo">
            <span>Como você quer calcular o ganho?</span>
            <div className="escolha-dupla" role="group" aria-label="Forma de cálculo">
              <button type="button" aria-pressed={mode === "margem"} onClick={() => setMode("margem")}>
                <strong>Parte do preço</strong>
                <small>De cada R$ 100 vendidos, quanto fica como ganho (margem sobre a venda)</small>
              </button>
              <button type="button" aria-pressed={mode === "acrescimo"} onClick={() => setMode("acrescimo")}>
                <strong>Acréscimo no custo</strong>
                <small>Quanto somar em cima do que custou (acréscimo sobre o custo)</small>
              </button>
            </div>
          </div>
          <Texto
            label={mode === "margem" ? "Margem sobre a venda" : "Acréscimo sobre o custo"}
            number
            suffix="%"
            value={f.pct}
            set={set("pct")}
          />
        </div>
        <div className="preco-conta">
          {r ? (
            <>
              <p className="preco-total" aria-live="polite">
                <span>Preço sugerido</span>
                <strong>{money(r.price)}</strong>
              </p>
              <div className="preco-vela" aria-hidden="true">
                {[...parts, ["Ganho", r.gain, "pg"] as [string, number, string]].map(
                  ([name, v, cls]) => (
                    <i key={name} className={cls} style={{ flexGrow: r!.price ? v / r!.price : 0 }} />
                  ),
                )}
              </div>
              <dl className="dados">
                {parts.map(([name, v, cls]) => (
                  <div key={name}>
                    <dt><i className={"cor " + cls} />{name}</dt>
                    <dd>{money(v)}</dd>
                  </div>
                ))}
                <div className="forte">
                  <dt>Custo total</dt>
                  <dd>{money(cost)}</dd>
                </div>
                <div className="forte">
                  <dt><i className="cor pg" />Ganho estimado</dt>
                  <dd>{money(r.gain)}</dd>
                </div>
              </dl>
              <p className="nota">
                Este ganho é {pct(r.margin)} do preço e {pct(r.markup)} sobre o
                custo. É uma estimativa: não desconta impostos, taxas e outras
                despesas, por isso não é lucro líquido.
              </p>
            </>
          ) : (
            <p role="alert" className="erro">{problem}</p>
          )}
        </div>
      </div>
    </>
  );
}

/* ───────── histórico ───────── */
export const dayName = (date: string) => {
  const d = date.slice(0, 10);
  if (d === today()) return "Hoje";
  if (d === today(1)) return "Ontem";
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
};
const localDay = (iso: string) => {
  if (!iso.endsWith("Z")) return iso.slice(0, 10);
  const d = new Date(iso);
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
};
function Linha({ list, s, short = false }: { list: Movement[]; s: State; short?: boolean }) {
  return (
    <ol className="linha-tempo">
      {list.map((h) => {
        const k = kindOf(h),
          Icon = kinds[k][1];
        const [what, ...rest] = h.text.split(" · ");
        const p = s.products.find((x) => x.id === h.productId && k !== "consumo");
        return (
          <li key={h.id} className={"k-" + k}>
            <span className="lt-icone">
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="lt-texto">
              {what}
              {!short && rest.length > 0 && <strong>{rest.join(" · ")}</strong>}
              <small>
                {dayName(localDay(h.date))},{" "}
                {new Date(h.date).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {h.note && " · " + h.note}
              </small>
            </span>
            {!short && p?.image && <img src={picture(p.image)} alt="" loading="lazy" />}
            <b>{h.amount}</b>
          </li>
        );
      })}
    </ol>
  );
}
export function Historico(c: Painel) {
  const { s } = c;
  const [k, setK] = useState<Kind | "">("");
  const [limit, setLimit] = useState(40);
  const list = s.history.filter((h) => !k || kindOf(h) === k);
  const groups = useMemo(() => {
    const g = new Map<string, Movement[]>();
    for (const h of list.slice(0, limit)) {
      const d = localDay(h.date);
      g.set(d, [...(g.get(d) || []), h]);
    }
    return [...g];
  }, [s, k, limit]);
  return (
    <>
      <Titulo>Histórico</Titulo>
      <div className="chips rolar" role="group" aria-label="Mostrar">
        <button type="button" aria-pressed={!k} onClick={() => setK("")}>
          Tudo
        </button>
        {(Object.keys(kinds) as Kind[]).map((id) => (
          <button key={id} type="button" aria-pressed={k === id} onClick={() => setK(id)}>
            {kinds[id][0]}
          </button>
        ))}
      </div>
      <div className="dias">
        {groups.map(([d, hs]) => (
          <section key={d}>
            <h2>{dayName(d)}</h2>
            <Linha list={hs} s={s} />
          </section>
        ))}
      </div>
      {list.length > limit && (
        <button type="button" className="btn linha" onClick={() => setLimit(limit + 40)}>
          Mostrar mais
        </button>
      )}
      {!list.length && <Vazio>Nada registrado deste tipo ainda.</Vazio>}
    </>
  );
}

/* ───────── guardar e restaurar ───────── */
export function Dados(c: Painel & { confirm: (x: Confirmacao) => void }) {
  const { s, save, say, confirm } = c;
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState("");
  const replace = (next: State, message: string) =>
    save((st) => {
      Object.assign(st, next);
    }, message);
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([toBackup(s)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "atelie-greek-homedecor-" + today() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    say("Cópia salva nos seus downloads.");
  };
  const upload = async (file?: File) => {
    setProblem("");
    if (!file) return;
    try {
      if (file.size > 12_000_000)
        throw Error("O arquivo é grande demais para ser um backup do ateliê.");
      const next = fromBackup(await file.text());
      confirm({
        title: "Usar esta cópia?",
        text: `O estoque atual será trocado por ${plural(next.products.length, "peça", "peças")}, ${plural(next.materials.length, "material", "materiais")} e ${plural(next.sales.length, "venda", "vendas")} da cópia.`,
        yes: "Usar a cópia",
        run: () => replace(next, "Cópia restaurada."),
      });
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Não foi possível ler o arquivo.");
    }
  };
  return (
    <>
      <Titulo>Guardar e restaurar</Titulo>
      <div className="dados-lista">
        <section>
          <h2>Guardar uma cópia</h2>
          <p>Baixa um arquivo com tudo: peças, materiais, vendas e fotografias.</p>
          <button type="button" className="btn" onClick={download}>
            <ArrowDownToLine size={20} /> Baixar cópia
          </button>
        </section>
        <section>
          <h2>Trazer uma cópia</h2>
          <p>Escolha um arquivo baixado antes. Ele é conferido antes de entrar.</p>
          <button type="button" className="btn linha" onClick={() => input.current?.click()}>
            <ArrowUpFromLine size={20} /> Escolher arquivo
          </button>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="backup"
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {problem && (
            <p role="alert" className="erro">
              {problem}
            </p>
          )}
        </section>
        <section>
          <h2>Voltar ao começo</h2>
          <p>Apaga o que você mudou e traz de volta os exemplos iniciais.</p>
          <button
            type="button"
            className="btn linha"
            onClick={() =>
              confirm({
                title: "Restaurar demonstração?",
                text: "Suas alterações e fotografias serão trocadas pelos exemplos fictícios do início.",
                yes: "Restaurar demonstração",
                danger: true,
                run: () => replace(seed(), "Demonstração restaurada."),
              })
            }
          >
            <RotateCcw size={20} /> Restaurar demonstração
          </button>
        </section>
        <section>
          <h2>Rever o passeio</h2>
          <p>Seis passos rápidos, num estoque de treino.</p>
          <button type="button" className="btn linha" onClick={startTour}>
            Conheça seu novo ateliê
          </button>
        </section>
      </div>
      <p className="nota">
        Os dados ficam só neste navegador. Não são enviados nem aparecem em outro
        aparelho, e podem se perder se o histórico do navegador for limpo. Como o
        painel é uma demonstração aberta, use apenas informações de exemplo.
      </p>
    </>
  );
}
export type Confirmacao = {
  title: string;
  text: string;
  yes: string;
  danger?: boolean;
  run: () => Promise<void>;
};
