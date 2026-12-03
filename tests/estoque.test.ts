import test from "node:test";
import assert from "node:assert/strict";
import {
  buy,
  convert,
  movePieces,
  produce,
  requirements,
  total,
  today,
  type State,
} from "../src/stock.ts";

function estoque(): State {
  const base = { category: "Exemplo", image: "", date: today(40), notes: "" };
  return {
    products: [
      {
        ...base,
        id: "vela",
        name: "Vela",
        cost: 5,
        price: 20,
        scent: "",
        lots: [{ date: today(40), free: 2, held: 0 }],
      },
    ],
    materials: [
      {
        ...base,
        id: "cera",
        name: "Cera",
        qty: 1,
        unit: "kg",
        min: 0.1,
        cost: 20,
        supplier: "",
      },
      {
        ...base,
        id: "ess",
        name: "Essência",
        qty: 0.1,
        unit: "L",
        min: 0.02,
        cost: 90,
        supplier: "",
      },
    ],
    recipes: {
      vela: [
        { id: "cera", qty: 200, unit: "g" },
        { id: "ess", qty: 15, unit: "ml" },
      ],
    },
    shopping: ["cera"],
    history: [],
    sales: [],
    wish: {},
    settings: { oldDays: 30 },
  };
}
test("Produção converte unidades, mantém a idade dos lotes e registra os dois estoques", () => {
  const s = estoque();
  assert.deepEqual(
    requirements(s, "vela", 2).map((r) => r.qty),
    [0.4, 0.03],
  );
  produce(s, "vela", 2);
  assert.deepEqual(
    s.materials.map((m) => m.qty),
    [0.6, 0.07],
  );
  assert.equal(total(s.products[0], "free"), 4);
  assert.deepEqual(
    s.products[0].lots.map((l) => l.date),
    [today(40), today()],
  );
  assert.equal(s.history.length, 3);
});
test("Falta de insumo bloqueia qualquer alteração", () => {
  const s = estoque(),
    before = structuredClone(s);
  assert.throws(() => produce(s, "vela", 8), /Faltam.*Cera.*Essência/);
  assert.deepEqual(s, before);
  assert.throws(() => convert(1, "ml", "g"), /compatível/);
});
test("Reserva, cancelamento e venda consomem apenas as unidades escolhidas", () => {
  const p = estoque().products[0];
  movePieces(p, 2, "reserve");
  movePieces(p, 1, "release");
  movePieces(p, 1, "soldHeld");
  assert.equal(total(p, "free"), 1);
  assert.equal(total(p, "held"), 0);
  assert.throws(() => movePieces(p, 2, "sell"), /quantidade/);
  movePieces(p, 1, "sell");
  assert.equal(p.lots.length, 0);
});
test("Compra atualiza o custo médio, o histórico e a lista manual", () => {
  const s = estoque();
  buy(s, s.materials[0], 1, 40);
  assert.equal(s.materials[0].cost, 30);
  assert.equal(s.materials[0].qty, 2);
  assert.deepEqual(s.shopping, []);
  assert.equal(s.history[0].amount, "+1 kg");
});
