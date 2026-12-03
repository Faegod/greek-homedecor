import { useSyncExternalStore } from "react";
import { seed } from "./seed";
import { validate, type State } from "./stock";

const key = "greek-homedecor.demo.v1";
let cache: State | null = null;
let raw: string | null = null;
let sandbox: State | null = null;
let undoPoint: { before: string | null; after: string } | null = null;
let readError = "";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

function stored() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function load(): State {
  const now = stored();
  if (cache && now === raw) return cache;
  raw = now;
  readError = "";
  if (!now) return (cache = seed());
  try {
    cache = validate(JSON.parse(now));
  } catch {
    readError =
      "Os dados salvos neste navegador não puderam ser lidos. Você está vendo os exemplos iniciais.";
    cache = seed();
  }
  return cache;
}
const snapshot = () => sandbox ?? cache ?? load();
window.addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  load();
  emit();
});
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const useStore = () => useSyncExternalStore(subscribe, snapshot);
export const storageProblem = () => readError;

/** Aplica uma alteração. Se a regra recusar, nada é gravado. */
export async function change(f: (s: State) => void, undoable = true) {
  if (sandbox) {
    const next = structuredClone(sandbox);
    f(next);
    sandbox = next;
    emit();
    return;
  }
  const run = () => {
    const next = structuredClone(load());
    f(next);
    const before = stored();
    const after = JSON.stringify(next);
    try {
      // dados que não puderam ser lidos ficam guardados antes de dar lugar aos novos
      if (readError && before) localStorage.setItem(key + ".ilegivel", before);
      localStorage.setItem(key, after);
    } catch {
      throw Error(
        "Não foi possível salvar no navegador. Confira o espaço disponível e tente uma foto menor.",
      );
    }
    cache = next;
    raw = after;
    readError = "";
    undoPoint = undoable ? { before, after } : null;
    emit();
  };
  if (navigator.locks) await navigator.locks.request(key, run);
  else run();
}
/** Desfaz a última alteração, se nada mudou depois dela. */
export function undo() {
  if (sandbox || !undoPoint || stored() !== undoPoint.after) return false;
  try {
    if (undoPoint.before === null) localStorage.removeItem(key);
    else localStorage.setItem(key, undoPoint.before);
  } catch {
    return false;
  }
  undoPoint = null;
  cache = null;
  load();
  emit();
  return true;
}
export const replaceAll = (next: State) =>
  change((s) => {
    Object.assign(s, next);
  });
/** O passeio guiado usa uma cópia descartável: nada chega ao navegador. */
export function startSandbox() {
  sandbox = seed();
  emit();
}
export function endSandbox() {
  sandbox = null;
  emit();
}
export const inSandbox = () => sandbox !== null;

/** Valor pequeno guardado no navegador (favoritos e presente em montagem). */
function local<T>(name: string, initial: T, ok: (v: unknown) => v is T) {
  const k = "greek-homedecor." + name;
  let value = initial;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(k) || "null");
    if (ok(parsed)) value = parsed;
  } catch {
    /* conteúdo ilegível: começa do zero */
  }
  const subs = new Set<() => void>();
  const listen = (f: () => void) => {
    subs.add(f);
    return () => void subs.delete(f);
  };
  const get = () => value;
  return {
    use: () => useSyncExternalStore(listen, get),
    get,
    set(next: T) {
      value = next;
      try {
        localStorage.setItem(k, JSON.stringify(next));
      } catch {
        /* sem espaço: vale só nesta visita */
      }
      subs.forEach((f) => f());
    },
  };
}
const strings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
export const favorites = local("favoritos", [] as string[], strings);
export const toggleFavorite = (id: string) => {
  const now = favorites.get();
  favorites.set(now.includes(id) ? now.filter((x) => x !== id) : [...now, id]);
};
export type Gift = { items: string[]; occasion: string; message: string };
const isGift = (v: unknown): v is Gift =>
  !!v &&
  typeof v === "object" &&
  strings((v as Gift).items) &&
  typeof (v as Gift).occasion === "string" &&
  typeof (v as Gift).message === "string";
export const giftStore = local<Gift>(
  "presente",
  { items: [], occasion: "", message: "" },
  isGift,
);
