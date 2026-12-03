export type Unit = "un" | "g" | "kg" | "ml" | "L";
export type Lot = { date: string; free: number; held: number };
export type Product = {
  id: string;
  name: string;
  category: string;
  scent: string;
  image: string;
  cost: number;
  price: number;
  date: string;
  notes: string;
  lots: Lot[];
};
export type Material = {
  id: string;
  name: string;
  category: string;
  image: string;
  qty: number;
  unit: Unit;
  min: number;
  cost: number;
  supplier: string;
  date: string;
  notes: string;
};
export type Ingredient = { id: string; qty: number; unit: Unit };
export type Kind =
  | "venda"
  | "reserva"
  | "compra"
  | "fabricacao"
  | "consumo"
  | "ajuste"
  | "cadastro";
export type Movement = {
  id: string;
  date: string;
  text: string;
  amount: string;
  materialId?: string;
  productId?: string;
  kind?: Kind;
  note?: string;
};
export type Sale = {
  id: string;
  date: string;
  productId: string;
  name: string;
  qty: number;
  total: number;
  cost: number;
  note: string;
};
export type State = {
  products: Product[];
  materials: Material[];
  recipes: Record<string, Ingredient[]>;
  shopping: string[];
  history: Movement[];
  sales: Sale[];
  /** quantidade desejada dos itens incluídos à mão na lista de compras */
  wish: Record<string, number>;
  settings: { oldDays: number };
};
export const units: Unit[] = ["un", "g", "kg", "ml", "L"];
const factors = { un: 1, g: 1, kg: 1000, ml: 1, L: 1000 };
export const family = (unit: Unit) =>
  unit === "un" ? "count" : unit === "g" || unit === "kg" ? "mass" : "volume";
export function convert(q: number, from: Unit, to: Unit) {
  if (family(from) !== family(to))
    throw Error("Escolha uma unidade compatível com o material.");
  return round((q * factors[from]) / factors[to]);
}
export const round = (v: number) => Math.round(v * 1e8) / 1e8;
export const num = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 5 });
/** Quantidade como se fala: 0,2 kg vira 200 g; 0,015 L vira 15 ml. */
export const amount = (q: number, unit: Unit) => {
  const small = Math.abs(q) < 1 && q !== 0;
  if (small && unit === "kg") return num(round(q * 1000)) + " g";
  if (small && unit === "L") return num(round(q * 1000)) + " ml";
  return num(q) + " " + unit;
};
export const money = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const today = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
};
export const age = (date: string) =>
  Math.floor((Date.parse(today()) - Date.parse(date)) / 86400000);
export const total = (p: Product, k: "free" | "held") =>
  p.lots.reduce((n, l) => n + l[k], 0);
export function log(
  s: State,
  text: string,
  amount: string,
  materialId?: string,
  extra: Pick<Movement, "kind" | "note" | "productId"> = {},
) {
  s.history.unshift({
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    text,
    amount,
    materialId,
    ...extra,
  });
}
/** Registros antigos não têm tipo; deduz pelo texto. */
export const kindOf = (m: Movement): Kind => {
  if (m.kind) return m.kind;
  const t = m.text.toLowerCase();
  if (t.includes("vendid")) return "venda";
  if (t.includes("reserva")) return "reserva";
  if (t.includes("comprad")) return "compra";
  if (t.includes("fabricad")) return "fabricacao";
  if (t.includes("consumid")) return "consumo";
  if (t.includes("corrigid") || t.includes("ajust")) return "ajuste";
  return "cadastro";
};
export function movePieces(
  p: Product,
  n: number,
  action: "sell" | "reserve" | "release" | "soldHeld",
) {
  const from = action === "release" || action === "soldHeld" ? "held" : "free";
  if (!Number.isInteger(n) || n < 1 || n > total(p, from))
    throw Error("Confira a quantidade de peças para esta ação.");
  for (const lot of [...p.lots].sort((a, b) => a.date.localeCompare(b.date))) {
    const used = Math.min(n, lot[from]);
    lot[from] -= used;
    n -= used;
    if (action === "reserve") lot.held += used;
    if (action === "release") lot.free += used;
    if (!n) break;
  }
  p.lots = p.lots.filter((l) => l.free + l.held > 0);
}
export function requirements(s: State, id: string, n: number) {
  if (!Number.isSafeInteger(n) || n <= 0)
    throw Error("Informe uma quantidade inteira maior que zero.");
  const recipe = s.recipes[id];
  if (!recipe?.length) throw Error("Cadastre uma receita para esta peça.");
  return recipe.map((i) => {
    const m = s.materials.find((m) => m.id === i.id);
    if (!m) throw Error("Revise o material da receita.");
    const qty = convert(i.qty * n, i.unit, m.unit);
    return {
      m,
      qty,
      cost: qty * m.cost,
      short: Math.max(0, round(qty - m.qty)),
    };
  });
}
export function produce(s: State, id: string, n: number) {
  const p = s.products.find((p) => p.id === id);
  if (!p) throw Error("Escolha uma peça.");
  const rows = requirements(s, id, n),
    missing = rows.filter((r) => r.short > 0);
  if (missing.length)
    throw Error(
      "Faltam " +
        missing
          .map((r) => num(r.short) + " " + r.m.unit + " de " + r.m.name)
          .join(", ") +
        ".",
    );
  const count = total(p, "free") + total(p, "held"),
    cost = rows.reduce((v, r) => v + r.cost, 0);
  for (const r of rows) {
    r.m.qty = round(r.m.qty - r.qty);
    log(
      s,
      "Material consumido · " + r.m.name,
      "−" + num(r.qty) + " " + r.m.unit,
      r.m.id,
      { kind: "consumo", productId: p.id },
    );
  }
  p.cost = (p.cost * count + cost) / (count + n);
  p.lots.push({ date: today(), free: n, held: 0 });
  log(s, "Peças fabricadas · " + p.name, "+" + n + " un", undefined, {
    kind: "fabricacao",
    productId: p.id,
  });
}
export function buy(
  s: State,
  m: Material,
  qty: number,
  amount: number,
  date = today(),
) {
  if (
    !Number.isFinite(qty) ||
    qty <= 0 ||
    !Number.isFinite(amount) ||
    amount < 0
  )
    throw Error("Confira a quantidade e o valor da compra.");
  m.cost = (m.qty * m.cost + amount) / (m.qty + qty);
  m.qty = round(m.qty + qty);
  m.date = date;
  s.shopping = s.shopping.filter((id) => id !== m.id);
  delete s.wish[m.id];
  log(s, "Material comprado · " + m.name, "+" + num(qty) + " " + m.unit, m.id, {
    kind: "compra",
    note: "Valor pago: " + money(amount),
  });
}
export const level = (m: Material): 0 | 1 | 2 =>
  m.qty <= m.min ? 0 : m.qty <= m.min * 1.25 ? 1 : 2;
export const status = (m: Material) =>
  (["Precisa comprar", "Próximo de acabar", "Estoque suficiente"] as const)[
    level(m)
  ];
/** Quantas peças os materiais de hoje permitem fabricar. */
export function maxUnits(s: State, id: string) {
  const recipe = s.recipes[id];
  if (!recipe?.length) return 0;
  return Math.min(
    ...recipe.map((i) => {
      const m = s.materials.find((m) => m.id === i.id);
      if (!m || i.qty <= 0) return 0;
      const per = convert(i.qty, i.unit, m.unit);
      return per > 0 ? Math.floor(round(m.qty / per)) : 0;
    }),
  );
}
export const br = (date: string) =>
  date.slice(0, 10).split("-").reverse().join("/");
export function sell(
  s: State,
  id: string,
  n: number,
  amount: number,
  opts: { date?: string; note?: string; held?: boolean } = {},
) {
  const p = s.products.find((p) => p.id === id);
  if (!p) throw Error("Escolha uma peça.");
  if (!Number.isFinite(amount) || amount < 0)
    throw Error("Confira o valor da venda.");
  const date = opts.date || today();
  if (date > today()) throw Error("A data da venda não pode ser no futuro.");
  movePieces(p, n, opts.held ? "soldHeld" : "sell");
  s.sales.unshift({
    id: crypto.randomUUID(),
    date,
    productId: p.id,
    name: p.name,
    qty: n,
    total: amount,
    cost: round(p.cost * n),
    note: opts.note || "",
  });
  log(
    s,
    (opts.held ? "Reserva vendida" : "Peças vendidas") + " · " + p.name,
    "−" + n + " un",
    undefined,
    {
      kind: "venda",
      productId: p.id,
      note: [
        money(amount),
        date === today() ? "" : "venda de " + br(date),
        opts.note,
      ]
        .filter(Boolean)
        .join(" · "),
    },
  );
}
export function adjustPieces(
  s: State,
  id: string,
  quantity: number,
  reason: string,
) {
  const p = s.products.find((p) => p.id === id);
  if (!p) throw Error("Escolha uma peça.");
  if (!Number.isInteger(quantity) || quantity < 0)
    throw Error("Informe uma quantidade inteira, a partir de zero.");
  if (!reason.trim()) throw Error("Conte o motivo do ajuste.");
  const diff = quantity - total(p, "free");
  if (!diff) throw Error("Esta já é a quantidade registrada.");
  if (diff > 0) p.lots.push({ date: today(), free: diff, held: 0 });
  else movePieces(p, -diff, "sell");
  log(
    s,
    "Estoque ajustado · " + p.name,
    (diff > 0 ? "+" : "−") + Math.abs(diff) + " un",
    undefined,
    { kind: "ajuste", productId: p.id, note: reason.trim() },
  );
}
export type Forgotten = { p: Product; lot: Lot; days: number };
export const forgotten = (s: State, days = s.settings.oldDays): Forgotten[] =>
  s.products
    .flatMap((p) =>
      p.lots
        .filter((l) => l.free > 0 && age(l.date) >= days)
        .map((lot) => ({ p, lot, days: age(lot.date) })),
    )
    .sort((a, b) => b.days - a.days);
export const toBuy = (s: State) =>
  s.materials
    .filter((m) => m.qty <= m.min || s.shopping.includes(m.id))
    .map((m) => ({
      m,
      need: round(
        s.wish[m.id] ||
          Math.max(m.unit === "un" ? 1 : m.min || 1, m.min * 2 - m.qty),
      ),
      manual: m.qty > m.min,
    }));
/**
 * Formação de preço. "margem" é a fatia do preço de venda que fica como ganho;
 * "acrescimo" é quanto se soma sobre o custo.
 */
export function priceFor(
  cost: number,
  percent: number,
  mode: "margem" | "acrescimo",
) {
  if (!Number.isFinite(cost) || cost < 0)
    throw Error("Confira os custos informados.");
  if (!Number.isFinite(percent) || percent < 0)
    throw Error("Informe uma porcentagem a partir de zero.");
  if (mode === "margem" && percent >= 100)
    throw Error("A margem sobre a venda precisa ser menor que 100%.");
  const price =
    mode === "margem"
      ? cost / (1 - percent / 100)
      : cost * (1 + percent / 100);
  const gain = price - cost;
  return {
    price,
    gain,
    margin: price ? (gain / price) * 100 : 0,
    markup: cost ? (gain / cost) * 100 : 0,
  };
}
const finite = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;
const text = (v: unknown): v is string => typeof v === "string";
const day = (v: unknown): v is string =>
  text(v) && /^\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v));
const rec = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const image = (v: unknown) =>
  text(v) &&
  (v === "" ||
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ||
    /^[./\w-]*assets\/[\w/-]+\.webp$/.test(v));
/** Confere o formato completo antes de aceitar dados de fora (backup ou navegador). */
export function validate(raw: unknown): State {
  const bad = (what: string): never => {
    throw Error("O arquivo não é um backup válido (" + what + ").");
  };
  if (!rec(raw)) return bad("conteúdo");
  const { products, materials, recipes, history } = raw;
  if (!Array.isArray(products) || !Array.isArray(materials))
    return bad("listas de peças e materiais");
  if (!rec(recipes)) return bad("receitas");
  if (!Array.isArray(history)) return bad("histórico");
  for (const p of products)
    if (
      !rec(p) ||
      ![p.id, p.name, p.category, p.scent, p.notes].every(text) ||
      !image(p.image) ||
      !finite(p.cost) ||
      !finite(p.price) ||
      !day(p.date) ||
      !Array.isArray(p.lots) ||
      !p.lots.every(
        (l) =>
          rec(l) &&
          day(l.date) &&
          finite(l.free) &&
          finite(l.held) &&
          Number.isInteger(l.free) &&
          Number.isInteger(l.held),
      )
    )
      return bad("peças");
  for (const m of materials)
    if (
      !rec(m) ||
      ![m.id, m.name, m.category, m.supplier, m.notes].every(text) ||
      !image(m.image) ||
      !finite(m.qty) ||
      !finite(m.min) ||
      !finite(m.cost) ||
      !day(m.date) ||
      !units.includes(m.unit as Unit)
    )
      return bad("materiais");
  const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id)).size;
  if (ids(products) !== products.length || ids(materials) !== materials.length)
    return bad("itens repetidos");
  const unitOf = new Map(
    (materials as Material[]).map((m) => [m.id, m.unit] as const),
  );
  for (const r of Object.values(recipes))
    if (
      !Array.isArray(r) ||
      new Set(r.map((i) => rec(i) && i.id)).size !== r.length ||
      !r.every(
        (i) =>
          rec(i) &&
          text(i.id) &&
          finite(i.qty) &&
          units.includes(i.unit as Unit) &&
          unitOf.has(i.id) &&
          family(unitOf.get(i.id)!) === family(i.unit as Unit),
      )
    )
      return bad("receitas");
  for (const h of history)
    if (
      !rec(h) ||
      ![h.id, h.text, h.amount].every(text) ||
      !day(h.date) ||
      ![h.note, h.kind, h.materialId, h.productId].every(
        (v) => v === undefined || text(v),
      )
    )
      return bad("histórico");
  const sales = raw.sales ?? [];
  if (
    !Array.isArray(sales) ||
    !sales.every(
      (v) =>
        rec(v) &&
        [v.id, v.productId, v.name, v.note].every(text) &&
        day(v.date) &&
        finite(v.qty) &&
        finite(v.total) &&
        finite(v.cost),
    )
  )
    return bad("vendas");
  const set = rec(raw.settings) ? raw.settings : {};
  return {
    products: products as Product[],
    materials: materials as Material[],
    recipes: recipes as State["recipes"],
    history: history as Movement[],
    shopping: Array.isArray(raw.shopping) ? raw.shopping.filter(text) : [],
    sales: sales as Sale[],
    wish: rec(raw.wish)
      ? (Object.fromEntries(
          Object.entries(raw.wish).filter(([, v]) => finite(v)),
        ) as Record<string, number>)
      : {},
    settings: {
      oldDays:
        finite(set.oldDays) && set.oldDays >= 1 ? Math.round(set.oldDays) : 30,
    },
  };
}
const app = "greek-homedecor";
export const toBackup = (s: State) =>
  JSON.stringify({
    app,
    versao: 2,
    criadoEm: new Date().toISOString(),
    dados: s,
  });
export function fromBackup(content: string): State {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    throw Error("Este arquivo não parece ser um backup do ateliê.");
  }
  if (!rec(raw) || raw.app !== app)
    throw Error("Este arquivo não parece ser um backup do ateliê.");
  return validate(raw.dados);
}
/** Lê números como se escreve no Brasil: "38,50", "1.250", "0.6". Vazio vira NaN. */
export function parseNum(v: string) {
  const t = v
    .trim()
    .replace(/^R\$\s*/i, "")
    .replace(/\s/g, "");
  if (!t) return NaN;
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
  return Number(t);
}
export const brNum = (v: number, digits = 5) =>
  v.toLocaleString("pt-BR", {
    maximumFractionDigits: digits,
    // dois dígitos é dinheiro: 35,00 e não 35
    minimumFractionDigits: digits === 2 ? 2 : 0,
    useGrouping: false,
  });
