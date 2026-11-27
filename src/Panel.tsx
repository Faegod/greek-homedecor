import { useEffect, useState } from "react";
import {
  House,
  Package,
  Boxes,
  ShoppingBasket,
  BookOpen,
  History,
  Plus,
  ShoppingBag,
  Hammer,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Pencil,
  Trash2,
  Image as PhotoIcon,
  Clock,
  Layers,
  Coins,
  Bookmark,
  Copy,
  Check,
  ChevronRight,
} from "lucide-react";
import { Brand } from "./Public";
import { cats, normalize } from "./catalog";
import { seed } from "./seed";
import {
  type State,
  total,
  status,
  num,
  money,
  age,
  type Product,
} from "./stock";
import { Form, titles, type Mode, type Save } from "./forms";
import { Dialog } from "./ui";
const key = "greek-homedecor.demo.v1";
function read() {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as State) : seed();
}
const sections = [
  ["resumo", "Visão geral", House],
  ["pecas", "Peças prontas", Package],
  ["materiais", "Materiais", Boxes],
  ["compras", "Lista de compras", ShoppingBasket],
  ["receitas", "Receitas de produtos", BookOpen],
  ["parado", "Dinheiro parado", Clock],
  ["historico", "Histórico", History],
] as const;
const quick = [
  ["product", "Cadastrei uma peça", Plus],
  ["sell", "Vendi uma peça", ShoppingBag],
  ["buy", "Comprei materiais", ShoppingBasket],
  ["produce", "Fabriquei novas peças", Hammer],
] as const;
export default function Panel({ section = "resumo" }: { section?: string }) {
  const [s, set] = useState<State>(() => {
      try {
        return read();
      } catch {
        return seed();
      }
    }),
    [mode, open] = useState<Mode | null>(null),
    [info, setInfo] = useState(""),
    [q, search] = useState(""),
    [filter, filterBy] = useState(""),
    [low, setLow] = useState(false),
    [list, layout] = useState(false),
    [msg, say] = useState(""),
    [copied, setCopied] = useState("");
  useEffect(() => {
    const sync = () => {
      try {
        set(read());
      } catch {
        say("Não foi possível ler o estoque salvo.");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    open(null);
    setInfo("");
    search("");
    filterBy("");
    setLow(false);
    setCopied("");
    window.scrollTo(0, 0);
  }, [section]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => say(""), 5000);
    return () => clearTimeout(t);
  }, [msg]);
  const persist: Save = async (change, message) => {
    const run = () => {
      let next: State;
      try {
        next = read();
        change(next);
        localStorage.setItem(key, JSON.stringify(next));
      } catch (e) {
        if (e instanceof DOMException)
          throw Error(
            "Não foi possível salvar no navegador. Confira o espaço disponível e tente uma foto menor.",
          );
        throw e;
      }
      set(next);
      say(message);
    };
    if (navigator.locks) await navigator.locks.request(key, run);
    else run();
  };
  const invoke = (kind: string, id?: string, quantity?: number) => {
    setInfo("");
    open({ kind, id, quantity });
  };
  const goto = (v: string) => (location.hash = "atelie/" + v);
  const buyList = s.materials
    .filter((m) => m.qty <= m.min || s.shopping.includes(m.id))
    .map((m) => ({
      m,
      need: Math.max(m.unit === "un" ? 1 : m.min || 1, m.min * 2 - m.qty),
    }));
  const old = s.products
    .flatMap((p) =>
      p.lots
        .filter((l) => l.free > 0 && age(l.date) >= 30)
        .map((l) => ({ p, l, days: age(l.date) })),
    )
    .sort((a, b) => b.days - a.days);
  const product = s.products.find((p) => p.id === info),
    material = s.materials.find((m) => m.id === info);
  const actions = (p: Product) => (
    <div className="action-wrap">
      {(["sell", "reserve", "release", "soldHeld"] as const).map((k) => (
        <button
          key={k}
          className="secondary"
          disabled={
            total(p, k === "release" || k === "soldHeld" ? "held" : "free") ===
            0
          }
          onClick={() => invoke(k, p.id)}
        >
          {titles[k]}
        </button>
      ))}
      <button className="secondary" onClick={() => invoke("editProduct", p.id)}>
        <Pencil size={16} /> Editar peça
      </button>
      <button className="secondary" onClick={() => invoke("remove", p.id)}>
        <Trash2 size={16} /> Excluir peça
      </button>
    </div>
  );
  const history = (limit: number) => (
    <div className="paper">
      {s.history.slice(0, limit).map((h) => (
        <div key={h.id} className="line">
          <div>
            {h.text}
            <small>
              {new Date(h.date).toLocaleString("pt-BR", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </small>
          </div>
          <b>{h.amount}</b>
        </div>
      ))}
    </div>
  );
  const filters = (options: string[], placeholder: string) => (
    <div className="filters">
      <label>
        <Search />
        <input
          aria-label={placeholder}
          placeholder={placeholder}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <label>
        <SlidersHorizontal />
        <select
          aria-label="Filtrar categoria"
          value={filter}
          onChange={(e) => filterBy(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={low}
          onChange={(e) => setLow(e.target.checked)}
        />
        {section === "pecas" ? "Estoque baixo (até 2)" : "Materiais a repor"}
      </label>
    </div>
  );
  const ps = s.products.filter(
    (p) =>
      (!filter || p.category === filter) &&
      normalize(p.name).includes(normalize(q)) &&
      (!low || total(p, "free") <= 2),
  );
  const ms = s.materials.filter(
    (m) =>
      (!filter || m.category === filter) &&
      normalize(m.name).includes(normalize(q)) &&
      (!low || m.qty <= m.min),
  );
  const purchaseText = buyList
    .map(
      ({ m, need }) =>
        m.name +
        " — " +
        num(need) +
        " " +
        m.unit +
        " · " +
        money(need * m.cost),
    )
    .join("\n");
  const tile = (
    title: string,
    value: string,
    Icon: typeof House,
    target: string,
  ) => (
    <button className="metric" onClick={() => goto(target)}>
      <Icon size={19} />
      <b>{value}</b>
      <span>{title}</span>
    </button>
  );
  return (
    <div className="panel">
      <header className="panel-head">
        <Brand />
        <span className="demo">Modo demonstração</span>
        <a href="#inicio">Voltar ao site</a>
      </header>
      <div className="panel-shell">
        <aside>
          <h2>Meu Ateliê</h2>
          <nav>
            {sections.map(([id, label, Icon]) => (
              <a
                key={id}
                className={id === section ? "selected" : ""}
                href={"#atelie/" + id}
              >
                <Icon size={18} />
                {label}
              </a>
            ))}
          </nav>
          <button className="restore" onClick={() => setInfo("reset")}>
            <RotateCcw size={16} /> Restaurar demonstração
          </button>
        </aside>
        <main className="work">
          <div className="kicker">
            <i /> MEU ATELIÊ
          </div>
          <h1>
            {sections.find(([id]) => id === section)?.[1] || "Visão geral"}
          </h1>
          {section === "resumo" && (
            <>
              <p className="sub">
                Acompanhe suas peças, materiais e encomendas.
              </p>
              <div className="quick">
                {quick.map(([id, title, Icon]) => (
                  <button key={id} onClick={() => invoke(id)}>
                    <Icon size={22} />
                    {title}
                  </button>
                ))}
              </div>
              <div className="metrics">
                {tile(
                  "Peças prontas, incluindo reservas",
                  num(
                    s.products.reduce(
                      (a, p) => a + total(p, "free") + total(p, "held"),
                      0,
                    ),
                  ),
                  Package,
                  "pecas",
                )}
                {tile(
                  "Peças reservadas",
                  num(s.products.reduce((a, p) => a + total(p, "held"), 0)),
                  Bookmark,
                  "pecas",
                )}
                {tile(
                  "Venda potencial do estoque",
                  money(
                    s.products.reduce(
                      (a, p) =>
                        a + (total(p, "free") + total(p, "held")) * p.price,
                      0,
                    ),
                  ),
                  Coins,
                  "pecas",
                )}
                {tile(
                  "Investido em materiais",
                  money(s.materials.reduce((a, m) => a + m.qty * m.cost, 0)),
                  Layers,
                  "materiais",
                )}
                {tile(
                  "Materiais na lista de compras",
                  num(buyList.length),
                  ShoppingBasket,
                  "compras",
                )}
                {tile(
                  "Peças paradas há 30 dias ou mais",
                  num(old.reduce((a, { l }) => a + l.free, 0)),
                  Clock,
                  "parado",
                )}
              </div>
              <h2>Últimas movimentações</h2>
              {history(5)}
              <button className="text-btn" onClick={() => goto("historico")}>
                Ver histórico completo
              </button>
            </>
          )}
          {section === "pecas" && (
            <>
              <div className="toolbar">
                <button className="btn" onClick={() => invoke("product")}>
                  <Plus size={17} /> Cadastrar peça
                </button>
                <button className="secondary" onClick={() => layout(!list)}>
                  {list ? <LayoutGrid /> : <List />}
                  {list ? "Mostrar cartões" : "Mostrar lista"}
                </button>
              </div>
              {filters(cats, "Buscar peça")}
              <div className={"inventory " + (list ? "listed" : "")}>
                {ps.map((p) => (
                  <button
                    className="stock-card"
                    key={p.id}
                    onClick={() => setInfo(p.id)}
                  >
                    {p.image ? <img src={p.image} alt="" /> : <PhotoIcon />}
                    <div>
                      <small>{p.category}</small>
                      <h3>{p.name}</h3>
                      <span>
                        {total(p, "free")} disponíveis · {total(p, "held")}{" "}
                        reservadas
                      </span>
                      <b>
                        Gerenciar peça <ChevronRight size={14} />
                      </b>
                    </div>
                  </button>
                ))}
              </div>
              {!ps.length && <p>Nenhuma peça encontrada.</p>}
            </>
          )}
          {section === "materiais" && (
            <>
              <div className="toolbar">
                <button className="btn" onClick={() => invoke("material")}>
                  <Plus /> Cadastrar material
                </button>
                <button className="secondary" onClick={() => invoke("buy")}>
                  Registrar compra
                </button>
              </div>
              {filters(
                [...new Set(s.materials.map((m) => m.category))],
                "Buscar material",
              )}
              <div className="paper">
                {ms.map((m) => (
                  <button
                    className="line row-button"
                    key={m.id}
                    onClick={() => setInfo(m.id)}
                  >
                    <span>
                      {m.name}
                      <small>
                        {m.category} · {num(m.qty)} {m.unit}
                      </small>
                    </span>
                    <span
                      className={
                        "status s" +
                        (m.qty <= m.min
                          ? "0"
                          : m.qty <= m.min * 1.25
                            ? "1"
                            : "2")
                      }
                    >
                      {status(m)}
                    </span>
                  </button>
                ))}
                {!ms.length && <p>Nenhum material encontrado.</p>}
              </div>
            </>
          )}
          {section === "compras" && (
            <>
              <p>
                Materiais no mínimo desejado e itens que você adicionou. A
                sugestão de compra considera o custo por unidade.
              </p>
              <div className="toolbar">
                <button className="btn" onClick={() => invoke("shop")}>
                  <Plus /> Adicionar material à lista
                </button>
                <button
                  className="secondary"
                  disabled={!buyList.length}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(purchaseText);
                      say("Lista copiada para compartilhar.");
                    } catch {
                      setCopied(purchaseText);
                    }
                  }}
                >
                  <Copy /> Copiar lista
                </button>
              </div>
              {copied && (
                <label>
                  Selecione e copie a lista
                  <textarea
                    readOnly
                    value={copied}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
              )}
              <div className="paper">
                {buyList.map(({ m, need }) => (
                  <div key={m.id} className="line">
                    <div>
                      {m.name}
                      <small>
                        Sugestão · {num(need)} {m.unit} · {money(m.cost * need)}
                      </small>
                    </div>
                    <button
                      className="secondary"
                      onClick={() => invoke("buy", m.id, need)}
                    >
                      <Check size={16} /> Comprei
                    </button>
                  </div>
                ))}
                {!buyList.length && (
                  <p>Lista em dia. Todos os materiais estão acima do mínimo.</p>
                )}
              </div>
              <h3>
                Compra estimada ·{" "}
                {money(
                  buyList.reduce((a, { m, need }) => a + m.cost * need, 0),
                )}
              </h3>
            </>
          )}
          {section === "receitas" && (
            <>
              <p>
                Defina quais materiais entram em uma peça. As quantidades desta
                demonstração são fictícias.
              </p>
              <div className="toolbar">
                <button className="btn" onClick={() => invoke("produce")}>
                  <Hammer /> Fabriquei novas peças
                </button>
                <button className="secondary" onClick={() => invoke("recipe")}>
                  <Plus /> Cadastrar receita
                </button>
              </div>
              <div className="paper">
                {Object.keys(s.recipes).map((id) => (
                  <button
                    key={id}
                    className="line row-button"
                    onClick={() => invoke("recipe", id)}
                  >
                    {s.products.find((p) => p.id === id)?.name}
                    <span>
                      {s.recipes[id].length} materiais <Pencil size={14} />
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          {section === "parado" && (
            <>
              <p>
                Peças disponíveis fabricadas há pelo menos 30 dias, das mais
                antigas às mais recentes.
              </p>
              <div className="paper">
                {old.map(({ p, l, days }, i) => (
                  <button
                    className="line row-button"
                    key={i}
                    onClick={() => setInfo(p.id)}
                  >
                    <div>
                      {p.name}
                      <small>
                        {l.free} un · {days} dias em estoque
                      </small>
                    </div>
                    <div>
                      Venda potencial {money(l.free * p.price)}
                      <small>Investido {money(l.free * p.cost)}</small>
                    </div>
                  </button>
                ))}
                {!old.length && <p>Você não tem peças paradas.</p>}
              </div>
            </>
          )}
          {section === "historico" && history(s.history.length)}
          <p className="local-note">
            Demonstração com dados fictícios. As alterações ficam neste
            navegador, sem sincronização entre dispositivos. Limpar o
            armazenamento apaga os dados. Use apenas informações de exemplo.
          </p>
        </main>
      </div>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
      {mode && (
        <Dialog title={titles[mode.kind]} close={() => open(null)}>
          <Form mode={mode} s={s} save={persist} close={() => open(null)} />
        </Dialog>
      )}
      {product && (
        <Dialog title={product.name} close={() => setInfo("")}>
          {product.image && (
            <img
              className="detail-photo"
              src={product.image}
              alt={product.name}
            />
          )}
          <p>
            {product.category}
            {product.scent && " · " + product.scent}
          </p>
          <p>
            {total(product, "free")} disponíveis · {total(product, "held")}{" "}
            reservadas
          </p>
          <p>
            Custo estimado {money(product.cost)} · Venda {money(product.price)}
          </p>
          <p>
            Fabricação inicial · {product.date.split("-").reverse().join("/")}
          </p>
          {product.notes && <p>{product.notes}</p>}
          {actions(product)}
        </Dialog>
      )}
      {material && (
        <Dialog title={material.name} close={() => setInfo("")}>
          {material.image && (
            <img
              className="detail-photo"
              src={material.image}
              alt={material.name}
            />
          )}
          <p>
            {material.category} · {status(material)}
          </p>
          <p>
            {num(material.qty)} {material.unit} disponíveis · Mínimo{" "}
            {num(material.min)} {material.unit}
          </p>
          <p>
            Custo por {material.unit} · {money(material.cost)}
            <br />
            Investido · {money(material.cost * material.qty)}
          </p>
          <p>
            Fornecedor · {material.supplier || "Sem registro"}
            <br />
            Compra · {material.date.split("-").reverse().join("/")}
          </p>
          {material.notes && <p>{material.notes}</p>}
          <div className="action-wrap">
            {["buy", "consume", "adjust", "editMaterial"].map((k) => (
              <button
                className="secondary"
                key={k}
                onClick={() => invoke(k, material.id)}
              >
                {titles[k]}
              </button>
            ))}
          </div>
          <h3>Movimentações</h3>
          {s.history
            .filter((h) => h.materialId === material.id)
            .map((h) => (
              <p key={h.id}>
                {new Date(h.date).toLocaleDateString("pt-BR")} · {h.text} ·{" "}
                {h.amount}
              </p>
            ))}
          {!s.history.some((h) => h.materialId === material.id) && (
            <p>Nenhuma movimentação registrada para este material.</p>
          )}
        </Dialog>
      )}
      {info === "reset" && (
        <Dialog title="Restaurar demonstração?" close={() => setInfo("")}>
          <p>
            Suas alterações e fotografias serão substituídas pelos dados
            fictícios iniciais.
          </p>
          <div className="action-wrap">
            <button className="secondary" onClick={() => setInfo("")}>
              Cancelar
            </button>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await persist(
                    (st) => Object.assign(st, seed()),
                    "Demonstração restaurada.",
                  );
                  setInfo("");
                } catch {
                  say("Não foi possível restaurar o armazenamento.");
                }
              }}
            >
              Restaurar demonstração
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
