export const cats = [
  "Velas aromáticas",
  "Aromatizadores de ambiente",
  "Perfumes e body splash",
  "Wax melts",
  "Kits aromáticos",
  "Lembrancinhas",
  "Presentes artesanais",
  "Coleções especiais e sazonais",
];
export const items = [
  [
    "amor-delicado",
    "Vela Amor Delicado",
    0,
    "Uma flor em relevo dá forma à cera clara desta vela em vidro.",
  ],
  [
    "aromatizador-floral",
    "Aromatizador floral",
    1,
    "Flores e varetas compõem este arranjo perfumado para a casa.",
  ],
  [
    "bella-vida",
    "Bella Vida",
    2,
    "Frascos delicados com válvula dourada para levar o aroma para o dia a dia.",
  ],
  [
    "wax-melts",
    "Wax melts",
    3,
    "Pequenas peças de cera perfumada para usar com um aromatizador próprio.",
  ],
  [
    "english-pear-kit",
    "Kit English Pear",
    4,
    "Frascos da linha English Pear reunidos em uma composição com flores brancas.",
  ],
  [
    "lembrancinhas",
    "Lembrancinhas aromáticas",
    5,
    "Pequenos presentes aromáticos com laços para marcar uma ocasião especial.",
  ],
  [
    "presente",
    "Presente English Pear",
    6,
    "Um conjunto da linha English Pear preparado para presentear.",
  ],
  [
    "natal",
    "Coleção de Natal",
    7,
    "Velas em forma de pinheiros com detalhes dourados para a decoração natalina.",
  ],
  [
    "mystic",
    "Mystic — Chá Branco com Cristais",
    0,
    "Vela em copo com cristais coloridos e fragrância de chá branco.",
  ],
  [
    "english-pear",
    "English Pear",
    2,
    "A linha English Pear em frascos de vidro com acabamento dourado.",
  ],
  [
    "vela-surpresa",
    "Vela Surpresa",
    0,
    "Vela em pote com tampa e ilustrações que dão um toque lúdico à peça.",
  ],
].map(([id, name, category, description]) => ({
  id: String(id),
  name: String(name),
  category: cats[Number(category)],
  description: String(description),
}));
export const asset = (id: string) => import.meta.env.BASE_URL + "assets/" + id;
export const photo = (id: string) => asset(id + ".webp");
export const instagram = "https://www.instagram.com/greek_homedecor/";
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
