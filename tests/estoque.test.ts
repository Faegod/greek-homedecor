import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/seed.ts";
import {
  adjustPieces,
  amount,
  brNum,
  buy,
  convert,
  forgotten,
  fromBackup,
  level,
  maxUnits,
  movePieces,
  parseNum,
  priceFor,
  produce,
  requirements,
  sell,
  toBackup,
  toBuy,
  validate,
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

test("Venda registra o que entrou e nunca deixa o estoque negativo", () => {
  const s = estoque();
  sell(s, "vela", 1, 18.5, { note: "balcão" });
  assert.equal(total(s.products[0], "free"), 1);
  assert.deepEqual(
    [s.sales[0].qty, s.sales[0].total, s.sales[0].cost],
    [1, 18.5, 5],
  );
  assert.equal(s.history[0].kind, "venda");
  const antes = structuredClone(s);
  assert.throws(() => sell(s, "vela", 2, 40));
  assert.throws(() => sell(s, "vela", 1, -1));
  assert.throws(() => sell(s, "vela", 1.5, 10));
  assert.throws(() => sell(s, "vela", 1, 10, { date: today(-1) }));
  assert.deepEqual(s, antes);
});
test("Reserva sai do disponível e só ela pode ser vendida como reservada", () => {
  const s = estoque();
  movePieces(s.products[0], 1, "reserve");
  assert.equal(total(s.products[0], "held"), 1);
  sell(s, "vela", 1, 20, { held: true });
  assert.equal(total(s.products[0], "held"), 0);
  assert.equal(total(s.products[0], "free"), 1);
  assert.throws(() => sell(s, "vela", 1, 20, { held: true }));
});
test("Ajuste exige motivo e corrige a quantidade para cima e para baixo", () => {
  const s = estoque();
  assert.throws(() => adjustPieces(s, "vela", 5, "  "), /motivo/);
  adjustPieces(s, "vela", 5, "contagem");
  assert.equal(total(s.products[0], "free"), 5);
  adjustPieces(s, "vela", 0, "quebra");
  assert.equal(total(s.products[0], "free"), 0);
  assert.throws(() => adjustPieces(s, "vela", -1, "erro"));
});
test("Dinheiro parado respeita o limite e começa pela peça mais antiga", () => {
  const s = estoque();
  s.products[0].lots.push({ date: today(100), free: 1, held: 0 });
  s.products[0].lots.push({ date: today(120), free: 0, held: 2 });
  assert.deepEqual(
    forgotten(s).map((x) => x.days),
    [100, 40],
  );
  assert.deepEqual(
    forgotten(s, 60).map((x) => x.days),
    [100],
  );
  // "mais de 40 dias" não inclui a peça com 40 dias exatos
  assert.deepEqual(
    forgotten(s, 40).map((x) => x.days),
    [100],
  );
});
test("Três alertas de material e lista de compras automática", () => {
  const s = estoque();
  const [cera, ess] = s.materials;
  assert.equal(level(cera), 2);
  cera.qty = 0.1;
  assert.equal(level(cera), 0);
  cera.qty = 0.12;
  assert.equal(level(cera), 1);
  ess.qty = 0;
  const lista = toBuy(s);
  assert.deepEqual(
    lista.map((x) => [x.m.id, x.manual]),
    [
      ["cera", true],
      ["ess", false],
    ],
  );
  assert.ok(lista.every((x) => x.need > 0));
});
test("Quantas peças dá para fazer vem do material que acaba primeiro", () => {
  const s = estoque();
  assert.equal(maxUnits(s, "vela"), 5);
  s.materials[1].qty = 0.03;
  assert.equal(maxUnits(s, "vela"), 2);
  assert.equal(maxUnits(s, "sem-receita"), 0);
});
test("Margem sobre a venda e acréscimo sobre o custo são contas diferentes", () => {
  const margem = priceFor(60, 40, "margem");
  assert.equal(margem.price, 100);
  assert.equal(Math.round(margem.markup * 10) / 10, 66.7);
  const acrescimo = priceFor(60, 40, "acrescimo");
  assert.equal(acrescimo.price, 84);
  assert.equal(Math.round(acrescimo.margin * 10) / 10, 28.6);
  assert.throws(() => priceFor(60, 100, "margem"));
  assert.throws(() => priceFor(NaN, 10, "acrescimo"));
});
test("Números são lidos e escritos como no Brasil", () => {
  assert.equal(parseNum("38,50"), 38.5);
  assert.equal(parseNum("R$ 1.250,90"), 1250.9);
  assert.equal(parseNum("1.250"), 1250);
  assert.equal(parseNum("0.6"), 0.6);
  assert.ok(Number.isNaN(parseNum("")));
  assert.ok(Number.isNaN(parseNum("abc")));
  assert.equal(brNum(35, 2), "35,00");
  assert.equal(brNum(0.6), "0,6");
  assert.equal(amount(0.2, "kg"), "200 g");
  assert.equal(amount(0.015, "L"), "15 ml");
  assert.equal(amount(3, "un"), "3 un");
});
test("Backup vai e volta igual e arquivos errados são recusados", () => {
  const s = estoque();
  sell(s, "vela", 1, 20);
  assert.deepEqual(fromBackup(toBackup(s)), JSON.parse(JSON.stringify(s)));
  assert.throws(() => fromBackup("isto não é json"));
  assert.throws(() => fromBackup("{}"));
  const ruim = JSON.parse(toBackup(s));
  ruim.dados.products[0].lots[0].free = -3;
  assert.throws(() => fromBackup(JSON.stringify(ruim)), /peças/);
  ruim.dados.products[0].lots[0].free = 1;
  ruim.dados.products[0].image = "javascript:alert(1)";
  assert.throws(() => fromBackup(JSON.stringify(ruim)), /peças/);
});
test("Dados da versão anterior do protótipo continuam abrindo", () => {
  const { sales, wish, settings, ...antigo } = estoque();
  const s = validate(antigo);
  assert.deepEqual(s.sales, []);
  assert.deepEqual(s.wish, {});
  assert.equal(s.settings.oldDays, 30);
  assert.equal(s.products.length, 1);
});
test("Os dados da demonstração são válidos", () => {
  const s = seed();
  assert.deepEqual(validate(structuredClone(s)), s);
});
