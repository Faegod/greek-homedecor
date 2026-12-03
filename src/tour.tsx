import { useEffect, useRef, useSyncExternalStore } from "react";
import { Check, X } from "lucide-react";
import { Olho } from "./brand";
import { calm } from "./motion";
import { go } from "./router";
import { endSandbox, startSandbox } from "./store";

export type TourEvent =
  | "abriu-produto"
  | "abriu-peca"
  | "venda"
  | "filtrou"
  | "producao"
  | "abriu-parado";
type Step = {
  route: string;
  title: string;
  text: string;
  /** recado que acompanha a pessoa dentro da janela aberta */
  inside?: string;
  target: string;
  event: TourEvent;
  praise: string;
};
const steps: Step[] = [
  {
    route: "catalogo",
    title: "A sua vitrine",
    text: "É assim que as pessoas conhecem as suas peças. Toque em uma fotografia para abrir.",
    target: "[data-cartao] a",
    event: "abriu-produto",
    praise: "Cada peça ganha uma página só dela.",
  },
  {
    route: "atelie/pecas",
    title: "O que está pronto",
    text: "Aqui ficam as peças do seu estoque, com a quantidade de cada uma. Toque em uma foto.",
    target: "[data-tour='peca']",
    event: "abriu-peca",
    praise: "Tudo sobre a peça em um lugar só.",
  },
  {
    route: "atelie/pecas",
    title: "Vendi uma peça",
    text: "Vendeu? Toque no botão Vendi, logo abaixo da foto.",
    inside: "Já veio tudo preenchido. É só tocar em Confirmar venda.",
    target: "[data-tour='vender']",
    event: "venda",
    praise: "Pronto: o estoque já foi atualizado.",
  },
  {
    route: "atelie/materiais",
    title: "O que está acabando",
    text: "Toque em Precisa comprar para ver só o que está faltando.",
    target: "[data-tour='precisa']",
    event: "filtrou",
    praise: "Estes também já estão na lista de compras.",
  },
  {
    route: "atelie/receitas",
    title: "Fabricar novas peças",
    text: "Escolha uma peça e toque em Fabricar. O sistema confere os materiais para você.",
    inside: "Veja os materiais conferidos e toque em Confirmar fabricação.",
    target: "[data-tour='fabricar']",
    event: "producao",
    praise: "Os materiais saíram e as peças novas entraram.",
  },
  {
    route: "atelie/parado",
    title: "Dinheiro parado",
    text: "A vela ao lado de cada peça vai se gastando com o tempo. Toque na peça mais antiga.",
    target: "[data-tour='parado']",
    event: "abriu-parado",
    praise: "Agora você sabe por onde começar a próxima promoção.",
  },
];
type Tour = { step: number; done: boolean };
const off: Tour = { step: -1, done: false };
let tour = off;
const subs = new Set<() => void>();
const put = (t: Tour) => {
  tour = t;
  subs.forEach((f) => f());
};
export const useTour = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => tour,
  );
export const tourActive = (t: Tour) => t.step >= 0;
export function startTour() {
  startSandbox();
  put({ step: 0, done: false });
  go(steps[0].route);
}
export function stopTour() {
  if (!tourActive(tour)) return;
  endSandbox();
  put(off);
}
function next() {
  const step = tour.step + 1;
  put({ step, done: false });
  if (steps[step]) go(steps[step].route);
}
export function tourEvent(e: TourEvent) {
  if (steps[tour.step]?.event === e && !tour.done)
    put({ ...tour, done: true });
}
function Conteudo({ inside = false }: { inside?: boolean }) {
  const { step, done } = useTour();
  const s = steps[step];
  if (!s) return null;
  return (
    <>
      <p className="passeio-passo">
        Passo {step + 1} de {steps.length}
        <span aria-hidden="true">
          {steps.map((_, i) => (
            <i key={i} className={i < step || (i === step && done) ? "on" : ""} />
          ))}
        </span>
      </p>
      {done ? (
        <>
          <p className="passeio-feito">
            <Check size={20} aria-hidden="true" /> {s.praise}
          </p>
          <div className="passeio-botoes">
            <button type="button" className="btn" onClick={next}>
              Continuar
            </button>
          </div>
        </>
      ) : (
        <>
          {!inside && <h2>{s.title}</h2>}
          <p>{inside ? (s.inside ?? s.text) : s.text}</p>
        </>
      )}
    </>
  );
}
/** Versão do recado para dentro das janelas, que ficam por cima de tudo. */
export function TourDica() {
  const t = useTour();
  const s = steps[t.step];
  if (!s || (!t.done && !s.inside)) return null;
  return (
    <div id="passeio-dica" className="passeio-dica" role="status">
      <Conteudo inside />
      <button type="button" className="elo" onClick={stopTour}>
        Sair do passeio
      </button>
    </div>
  );
}
export function Passeio({ route }: { route: string }) {
  const t = useTour();
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const s = steps[t.step];
  const here =
    !!s &&
    (route === s.route ||
      (s.event === "abriu-produto" && route.startsWith("produto/")));
  useEffect(() => {
    if (route.startsWith("produto/")) tourEvent("abriu-produto");
  }, [route, t.step]);
  // leva quem usa teclado ou leitor de tela até o recado do passo
  useEffect(() => {
    if (t.step < 0) return;
    const wait = setTimeout(
      () => {
        const a = document.activeElement;
        if (!a || a === document.body || a.tagName === "H1")
          card.current?.focus({ preventScroll: true });
      },
      t.done ? 60 : 1100,
    );
    return () => clearTimeout(wait);
  }, [t]);
  // destaque acompanha o alvo sem bloquear o toque
  useEffect(() => {
    const el = ring.current;
    if (!s || t.done || !here || !el) return;
    let frame = 0,
      last = "",
      found = false;
    const follow = () => {
      const target = document.querySelector<HTMLElement>(s.target);
      const r = target?.getBoundingClientRect();
      const now = r
        ? [r.x - 8, r.y - 8, r.width + 16, r.height + 16].map(Math.round).join()
        : "";
      if (target && !found) {
        found = true;
        target.scrollIntoView({
          // no celular o recado ocupa a metade de baixo
          block: innerWidth < 960 ? "start" : "center",
          behavior: calm() ? "auto" : "smooth",
        });
      }
      if (now !== last) {
        last = now;
        el.style.opacity = r && r.width ? "1" : "0";
        if (r) {
          el.style.transform = `translate(${r.x - 8}px,${r.y - 8}px)`;
          el.style.width = r.width + 16 + "px";
          el.style.height = r.height + 16 + "px";
        }
      }
      frame = requestAnimationFrame(follow);
    };
    const wait = setTimeout(follow, 500);
    return () => {
      clearTimeout(wait);
      cancelAnimationFrame(frame);
      el.style.opacity = "0";
    };
  }, [t, here, s]);
  if (!tourActive(t)) return null;
  const finished = t.step >= steps.length;
  return (
    <>
      <div ref={ring} className="passeio-alvo" aria-hidden="true" />
      <aside
        ref={card}
        tabIndex={-1}
        className={"passeio" + (finished ? " fim" : "")}
        aria-label="Conheça seu novo ateliê"
      >
        <div className="passeio-cabeca">
          <Olho size={34} segue />
          <span>
            Conheça seu novo ateliê
            <small>Treino: nada aqui altera o seu estoque</small>
          </span>
          <button
            type="button"
            className="redondo"
            aria-label="Sair do passeio"
            onClick={stopTour}
          >
            <X size={22} />
          </button>
        </div>
        <div aria-live="polite">
          <div key={t.step + String(t.done)} className="passeio-corpo">
          {finished ? (
            <>
              <h2>O ateliê é seu.</h2>
              <p>
                Você já sabe o principal: ver as peças, vender, repor, fabricar e
                achar o que ficou esquecido. O treino não mudou nada no seu
                estoque.
              </p>
              <div className="passeio-botoes">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    stopTour();
                    go("atelie/resumo");
                  }}
                >
                  Abrir o Meu Ateliê
                </button>
                <button type="button" className="elo" onClick={startTour}>
                  Repetir
                </button>
              </div>
            </>
          ) : here ? (
            <>
              <Conteudo />
              {!t.done && (
                <button type="button" className="elo" onClick={next}>
                  Pular este passo
                </button>
              )}
            </>
          ) : (
            <>
              <p>Você saiu do caminho do passeio.</p>
              <div className="passeio-botoes">
                <button
                  type="button"
                  className="btn"
                  onClick={() => go(s.route)}
                >
                  Voltar ao passo {t.step + 1}
                </button>
              </div>
            </>
          )}
          </div>
        </div>
      </aside>
    </>
  );
}
