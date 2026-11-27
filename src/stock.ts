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
export type Movement = {
  id: string;
  date: string;
  text: string;
  amount: string;
  materialId?: string;
};
export type State = {
  products: Product[];
  materials: Material[];
  recipes: Record<string, Ingredient[]>;
  shopping: string[];
  history: Movement[];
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
) {
  s.history.unshift({
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    text,
    amount,
    materialId,
  });
}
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
    );
  }
  p.cost = (p.cost * count + cost) / (count + n);
  p.lots.push({ date: today(), free: n, held: 0 });
  log(s, "Peças fabricadas · " + p.name, "+" + n + " un");
}
export function buy(s: State, m: Material, qty: number, amount: number) {
  if (
    !Number.isFinite(qty) ||
    qty <= 0 ||
    !Number.isFinite(amount) ||
    amount < 0
  )
    throw Error("Confira a quantidade e o valor da compra.");
  m.cost = (m.qty * m.cost + amount) / (m.qty + qty);
  m.qty = round(m.qty + qty);
  m.date = today();
  s.shopping = s.shopping.filter((id) => id !== m.id);
  log(s, "Material comprado · " + m.name, "+" + num(qty) + " " + m.unit, m.id);
}
export const status = (m: Material) =>
  m.qty <= m.min
    ? "Precisa repor"
    : m.qty <= m.min * 1.25
      ? "Próximo do mínimo"
      : "Suficiente";
