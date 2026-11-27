import { items, photo } from "./catalog";
import { today, type Material, type Unit, type State } from "./stock";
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
  const products = items.map((i, n) => ({
    id: i.id,
    name: i.name,
    category: i.category,
    image: photo(i.id),
    scent:
      i.id === "mystic"
        ? "Chá branco"
        : i.id.includes("english-pear")
          ? "English Pear"
          : "",
    cost: 12 + n,
    price: 35 + n * 3,
    date: today(4 + n * 6),
    notes: "",
    lots: [
      { date: today(4 + n * 6), free: 2 + (n % 5), held: n % 4 === 0 ? 1 : 0 },
    ],
  }));
  const recipe = [
    { id: "m0", qty: 200, unit: "g" },
    { id: "m1", qty: 15, unit: "ml" },
    ...[2, 3, 4, 5, 6].map((i) => ({ id: "m" + i, qty: 1, unit: "un" })),
  ] as State["recipes"][string];
  return {
    products,
    materials,
    recipes: {
      "amor-delicado": recipe,
      mystic: recipe,
      "vela-surpresa": recipe,
    },
    shopping: [],
    history: [
      {
        id: "reserva-inicial",
        date: today(1) + "T15:00:00",
        text: "Reserva realizada · Kit English Pear",
        amount: "1 un",
      },
      {
        id: "venda-inicial",
        date: today(2) + "T10:30:00",
        text: "Peças vendidas · Bella Vida",
        amount: "2 un",
      },
      {
        id: "producao-inicial",
        date: today(4) + "T12:00:00",
        text: "Peças fabricadas · Vela Amor Delicado",
        amount: "3 un",
      },
      {
        id: "compra-inicial",
        date: today(12) + "T09:00:00",
        text: "Material comprado · Pavios",
        amount: "+36 un",
        materialId: "m2",
      },
    ],
  };
}
