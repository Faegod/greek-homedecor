import { items, photo, scents } from "./catalog.ts";
import { today, type Material, type Unit, type State } from "./stock.ts";
export function seed(): State {
  const rows: [string, string, number, Unit, number, number][] = [
    ["Cera vegetal", "Ceras e bases", 5, "kg", 1, 38],
    ["Essência aromática", "Fragrâncias", 0.5, "L", 0.1, 190],
    ["Pavios", "Componentes", 36, "un", 12, 0.6],
    ["Potes de vidro", "Recipientes", 20, "un", 6, 5],
    ["Tampas", "Componentes", 20, "un", 6, 2],
    ["Rótulos", "Acabamentos", 45, "un", 15, 0.65],
    ["Embalagens", "Embalagens", 18, "un", 10, 2.5],
    ["Frascos", "Recipientes", 4, "un", 6, 4.5],
    ["Corantes", "Acabamentos", 18, "g", 15, 0.2],
    ["Base aromática", "Ceras e bases", 1.2, "L", 1, 26],
    ["Varetas difusoras", "Componentes", 50, "un", 20, 0.35],
    ["Fitas", "Acabamentos", 6, "un", 8, 1.8],
    ["Laços", "Acabamentos", 16, "un", 10, 1.2],
    ["Caixas", "Embalagens", 2, "un", 5, 6],
    ["Sacolas", "Embalagens", 20, "un", 10, 3],
    ["Elementos decorativos", "Acabamentos", 28, "un", 10, 1.5],
    ["Cristais decorativos", "Acabamentos", 220, "g", 200, 0.12],
  ];
  const materials: Material[] = rows.map(
    ([name, category, qty, unit, min, cost], i) => ({
      id: "m" + i,
      name,
      category,
      qty,
      unit,
      min,
      cost,
      date: today(12),
      image: "",
      supplier: "Fornecedor de demonstração",
      notes: "",
    }),
  );
  // idade fictícia de cada peça, em dias, na ordem do catálogo
  const ages = [4, 38, 12, 6, 21, 47, 3, 96, 9, 64, 118];
  const products = items.map((i, n) => ({
    id: i.id,
    name: i.name,
    category: i.category,
    image: photo(i.id),
    scent: scents[i.id] || "",
    cost: 12 + n,
    price: 35 + n * 3,
    date: today(ages[n] ?? 10),
    notes: "",
    lots: [
      {
        date: today(ages[n] ?? 10),
        free: 2 + (n % 5),
        held: n % 4 === 0 ? 1 : 0,
      },
    ],
  }));
  const recipe = [
    { id: "m0", qty: 200, unit: "g" },
    { id: "m1", qty: 15, unit: "ml" },
    ...[2, 3, 4, 5, 6].map((i) => ({ id: "m" + i, qty: 1, unit: "un" })),
  ] as State["recipes"][string];
  const melts = [
    { id: "m0", qty: 90, unit: "g" },
    { id: "m1", qty: 8, unit: "ml" },
    { id: "m6", qty: 1, unit: "un" },
  ] as State["recipes"][string];
  const splash = [
    { id: "m9", qty: 120, unit: "ml" },
    { id: "m1", qty: 10, unit: "ml" },
    { id: "m7", qty: 1, unit: "un" },
    { id: "m5", qty: 1, unit: "un" },
  ] as State["recipes"][string];
  const sale = (n: number, days: number, qty: number, id: string) => {
    const p = products.find((p) => p.id === id)!;
    return {
      id: "venda-" + n,
      date: today(days),
      productId: id,
      name: p.name,
      qty,
      total: p.price * qty,
      cost: p.cost * qty,
      note: "",
    };
  };
  type Move = State["history"][number];
  const move = (
    days: number,
    time: string,
    kind: Move["kind"],
    text: string,
    amount: string,
    extra: Partial<Move> = {},
  ): Move => ({
    id: "exemplo-" + days + time,
    date: today(days) + "T" + time + ":00",
    kind,
    text,
    amount,
    ...extra,
  });
  return {
    products,
    materials,
    recipes: {
      "amor-delicado": recipe,
      mystic: structuredClone(recipe),
      "vela-surpresa": structuredClone(recipe),
      "wax-melts": melts,
      "english-pear": splash,
    },
    shopping: [],
    wish: {},
    settings: { oldDays: 30 },
    sales: [
      sale(1, 2, 2, "bella-vida"),
      sale(2, 5, 1, "mystic"),
      sale(3, 8, 3, "wax-melts"),
      sale(4, 15, 1, "english-pear-kit"),
      sale(5, 24, 2, "lembrancinhas"),
    ],
    history: [
      move(1, "15:00", "reserva", "Reserva realizada · Kit English Pear", "1 un", {
        productId: "english-pear-kit",
      }),
      move(2, "10:30", "venda", "Peças vendidas · Bella Vida", "−2 un", {
        productId: "bella-vida",
      }),
      move(4, "12:00", "fabricacao", "Peças fabricadas · Vela Amor Delicado", "+3 un", {
        productId: "amor-delicado",
      }),
      move(4, "11:58", "consumo", "Material consumido · Cera vegetal", "−0,6 kg", {
        materialId: "m0",
      }),
      move(5, "17:10", "venda", "Peças vendidas · Mystic — Chá Branco com Cristais", "−1 un", {
        productId: "mystic",
      }),
      move(8, "14:20", "venda", "Peças vendidas · Wax melts", "−3 un", {
        productId: "wax-melts",
      }),
      move(10, "09:40", "ajuste", "Estoque ajustado · Presente English Pear", "−1 un", {
        productId: "presente",
        note: "Embalagem amassada (exemplo)",
      }),
      move(12, "09:00", "compra", "Material comprado · Pavios", "+36 un", {
        materialId: "m2",
      }),
      move(15, "11:00", "venda", "Peças vendidas · Kit English Pear", "−1 un", {
        productId: "english-pear-kit",
      }),
      move(24, "16:45", "venda", "Peças vendidas · Lembrancinhas aromáticas", "−2 un", {
        productId: "lembrancinhas",
      }),
    ],
  };
}
