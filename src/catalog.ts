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
export const asset = (id: string) =>
  (import.meta.env?.BASE_URL ?? "./") + "assets/" + id;
export const photo = (id: string) => asset("hd/" + id + ".webp");
/** Cadastros antigos guardam o endereço da foto original; usa a versão preparada. */
export const picture = (src: string) =>
  src.replace(/assets\/([\w-]+)\.webp$/, "assets/hd/$1.webp");
/** Fotografias de cada peça, na ordem de apresentação. */
const photos: Record<string, string[]> = {
  "amor-delicado": ["amor-delicado", "amor-delicado-detalhe"],
  "wax-melts": ["wax-melts", "wax-melts-detalhe"],
  "english-pear-kit": ["english-pear-kit", "english-pear-presente"],
  presente: ["presente", "english-pear-presente"],
  natal: ["natal", "natal-detalhe", "kit-natal"],
  mystic: ["mystic", "mystic-detalhe"],
  "english-pear": ["english-pear", "english-pear-presente"],
  "vela-surpresa": ["vela-surpresa", "vela-surpresa-detalhe"],
};
export const photosOf = (id: string) => photos[id] || [id];
/** Fragrâncias legíveis nos rótulos fotografados. */
export const scents: Record<string, string> = {
  "amor-delicado": "Nectarine Blossom",
  mystic: "Chá branco",
  "english-pear": "English Pear",
  "english-pear-kit": "English Pear",
  presente: "English Pear",
};
export type Item = (typeof items)[number];
export const itemOf = (id: string) => items.find((i) => i.id === id);
/** Abertura editorial de cada coleção, na ordem de `cats`. */
export const chapters: { text: string; photos: string[] }[] = [
  {
    text: "Cera, vidro e relevo. Peças para acender ou só deixar à vista.",
    photos: ["amor-delicado", "mystic", "vela-aromatica"],
  },
  {
    text: "Varetas e frascos que ocupam a casa sem pressa.",
    photos: ["colecao-atelie", "aromatizador-floral"],
  },
  {
    text: "Frascos de vidro com acabamento dourado, para levar na pele e na bolsa.",
    photos: ["bella-vida", "english-pear"],
  },
  {
    text: "Pequenas peças de cera para derreter aos poucos.",
    photos: ["wax-melts", "wax-melts-detalhe"],
  },
  {
    text: "Uma mesma fragrância em formatos que combinam entre si.",
    photos: ["english-pear-kit", "english-pear"],
  },
  {
    text: "Laços e potes pequenos para quem divide uma data com você.",
    photos: ["lembrancinhas"],
  },
  {
    text: "A caixa já pronta, com flores e tudo no lugar.",
    photos: ["english-pear-presente", "presente"],
  },
  {
    text: "Pinheiros, trenzinhos e velas que aparecem só em certas épocas do ano.",
    photos: ["natal", "kit-natal", "vela-surpresa"],
  },
];
/** Sugestões editoriais de demonstração — não descrevem propriedades dos produtos. */
export const moments = [
  {
    id: "relaxamento",
    name: "Relaxamento",
    line: "Fim do dia, luz baixa, uma peça acesa ao lado.",
    items: ["mystic", "wax-melts", "amor-delicado"],
  },
  {
    id: "aconchego",
    name: "Aconchego",
    line: "A sala arrumada para ninguém ter vontade de ir embora.",
    items: ["wax-melts", "aromatizador-floral", "vela-surpresa"],
  },
  {
    id: "presentes",
    name: "Presentes",
    line: "Para entregar em mãos, já com laço.",
    items: ["presente", "lembrancinhas", "english-pear-kit"],
  },
  {
    id: "decoracao",
    name: "Decoração",
    line: "Peças que seguram uma mesa mesmo apagadas.",
    items: ["amor-delicado", "natal", "english-pear-kit"],
  },
  {
    id: "especiais",
    name: "Momentos especiais",
    line: "Festas, datas e a mesa posta com antecedência.",
    items: ["natal", "bella-vida", "english-pear"],
  },
];
export const instagram = "https://www.instagram.com/greek_homedecor/";
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
