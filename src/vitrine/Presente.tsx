import { useLayoutEffect, useRef, useState } from "react";
import { Check, Copy, Plus, X } from "lucide-react";
import { cats, itemOf, items, photo } from "../catalog";
import { Linhas, Sobe } from "../brand";
import { calm, ease } from "../motion";
import { giftStore } from "../store";

const limit = 5;
const occasions = [
  "Aniversário",
  "Casa nova",
  "Agradecimento",
  "Chá e casamento",
  "Natal",
  "Sem motivo",
];
export default function Presente({ ask }: { ask: (m: string) => void }) {
  const gift = giftStore.use();
  const [cat, setCat] = useState(-1);
  const [note, setNote] = useState("");
  const from = useRef<{ id: string; rect: DOMRect } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const chosen = gift.items.filter((id) => itemOf(id));
  const full = chosen.length >= limit;

  // a peça voa da prateleira até a caixa
  useLayoutEffect(() => {
    const f = from.current;
    from.current = null;
    if (!f || calm()) return;
    const el = box.current?.querySelector<HTMLElement>(
      `[data-na-caixa="${CSS.escape(f.id)}"]`,
    );
    if (!el) return;
    const to = el.getBoundingClientRect();
    el.animate(
      [
        {
          transform: `translate(${f.rect.x - to.x}px, ${f.rect.y - to.y}px) scale(${f.rect.width / to.width})`,
          transformOrigin: "0 0",
          zIndex: 9,
        },
        {
          transform: "translate(0,-26px) scale(1.04)",
          transformOrigin: "0 0",
          offset: 0.72,
          zIndex: 9,
        },
        { transform: "none", transformOrigin: "0 0" },
      ],
      { duration: 760, easing: ease.cal },
    );
  }, [chosen.length]);

  const set = (patch: Partial<typeof gift>) => {
    setNote("");
    giftStore.set({ ...giftStore.get(), ...patch });
  };
  // lê de novo na hora: outra peça pode ter saído durante a animação
  const current = () => giftStore.get().items.filter((id) => itemOf(id));
  const add = (id: string, el: HTMLElement) => {
    if (current().length >= limit) return;
    const img = el.querySelector(".foto");
    if (img) from.current = { id, rect: img.getBoundingClientRect() };
    set({ items: [...current(), id] });
  };
  const remove = (id: string) => {
    const el = box.current?.querySelector<HTMLElement>(
      `[data-na-caixa="${CSS.escape(id)}"]`,
    );
    const done = () => {
      set({ items: current().filter((x) => x !== id) });
      setTimeout(() => {
        if (document.activeElement === document.body)
          (
            box.current?.querySelector<HTMLElement>("button") ?? box.current
          )?.focus({ preventScroll: true });
      }, 60);
    };
    if (!el || calm()) return done();
    el.animate(
      { transform: "translateY(-46px) scale(.82)", opacity: 0 },
      { duration: 260, easing: "ease-in", fill: "forwards" },
    ).onfinish = done;
  };
  const summary = [
    "Gostaria de conversar sobre um presente:",
    ...chosen.map((id) => "• " + itemOf(id)!.name),
    gift.occasion && "Ocasião: " + gift.occasion,
    gift.message.trim() && "Recado: “" + gift.message.trim() + "”",
  ]
    .filter(Boolean)
    .join("\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setNote("Resumo copiado.");
    } catch {
      setNote("Selecione o resumo acima para copiar.");
    }
  };
  const shelf = items.filter((i) => cat < 0 || i.category === cats[cat]);
  return (
    <section className="presente">
      <header className="presente-topo">
        <Linhas as="h1" lines={["Monte", "seu presente"]} />
        <Sobe>
          <p>
            Uma prévia de como poderia ser. Nada é cobrado nem enviado: no fim,
            o resumo fica pronto para conversar com o ateliê.
          </p>
        </Sobe>
      </header>
      <div className="presente-mesa">
        <div
          ref={box}
          tabIndex={-1}
          className={"caixa" + (chosen.length ? " cheia" : "") + (gift.occasion ? " com-fita" : "")}
          data-ocasiao={Math.max(0, occasions.indexOf(gift.occasion))}
        >
          <div className="caixa-fundo">
            {!chosen.length && (
              <p className="caixa-vazia">
                A caixa está vazia. Toque em uma peça da prateleira.
              </p>
            )}
            <ul className={"caixa-pecas q" + chosen.length} aria-label="Peças escolhidas">
              {chosen.map((id) => (
                <li key={id} data-na-caixa={id}>
                  <div className="foto">
                    <img src={photo(id)} alt={itemOf(id)!.name} />
                  </div>
                  <button
                    type="button"
                    className="redondo"
                    aria-label={"Tirar " + itemOf(id)!.name}
                    onClick={() => remove(id)}
                  >
                    <X size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="caixa-frente">
            <svg className="caixa-laco" viewBox="0 0 220 120" aria-hidden="true">
              <path d="M110 58C70 4 14 8 18 46C22 82 78 76 110 58Z" />
              <path d="M110 58C150 4 206 8 202 46C198 82 142 76 110 58Z" />
              <path d="M104 60C92 84 78 100 56 116L82 112L88 120C100 100 108 82 112 62Z" />
              <path d="M116 60C128 84 142 100 164 116L138 112L132 120C120 100 112 82 108 62Z" />
              <ellipse cx="110" cy="58" rx="15" ry="13" />
            </svg>
            <p className="caixa-cartao">
              {gift.message.trim() || (
                <span>O recado aparece aqui</span>
              )}
              {gift.occasion && <small>{gift.occasion}</small>}
            </p>
          </div>
        </div>
        <div className="prateleira">
          <div className="prateleira-topo">
            <h2>1. Escolha as peças</h2>
            <span aria-live="polite">
              {chosen.length} de {limit}
            </span>
          </div>
          <div className="filtros" role="group" aria-label="Filtrar peças">
            <button type="button" aria-pressed={cat < 0} onClick={() => setCat(-1)}>
              Tudo
            </button>
            {cats.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === i}
                onClick={() => setCat(i)}
              >
                {c}
              </button>
            ))}
          </div>
          <ul className="prateleira-pecas">
            {shelf.map((i) => {
              const on = chosen.includes(i.id);
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={!on && full}
                    onClick={(e) =>
                      on ? remove(i.id) : add(i.id, e.currentTarget)
                    }
                  >
                    <div className="foto arco">
                      <img src={photo(i.id)} alt="" loading="lazy" />
                      <span className="marca-mais" aria-hidden="true">
                        {on ? <Check size={16} /> : <Plus size={16} />}
                      </span>
                    </div>
                    <span>{i.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {full && (
            <p className="presente-nota">
              A caixa está completa. Tire uma peça para trocar.
            </p>
          )}
          <h2>2. A ocasião</h2>
          <div className="filtros solto" role="group" aria-label="Ocasião">
            {occasions.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={gift.occasion === o}
                onClick={() =>
                  set({ occasion: gift.occasion === o ? "" : o })
                }
              >
                {o}
              </button>
            ))}
          </div>
          <h2 id="recado">3. O recado</h2>
          <div className="campo">
            <textarea
              aria-labelledby="recado"
              maxLength={140}
              value={gift.message}
              placeholder="Escreva algumas palavras para o cartão"
              onChange={(e) => set({ message: e.target.value })}
            />
            <small>{140 - gift.message.length} letras restantes</small>
          </div>
        </div>
      </div>
      <div className="presente-resumo no-escuro">
        <h2>Seu presente</h2>
        {chosen.length ? (
          <>
            <ol>
              {chosen.map((id) => (
                <li key={id}>{itemOf(id)!.name}</li>
              ))}
            </ol>
            <p>
              {gift.occasion
                ? "Para: " + gift.occasion
                : "Escolha uma ocasião, se quiser."}
            </p>
            {gift.message.trim() && <blockquote>{gift.message}</blockquote>}
            <div className="presente-acoes">
              <button type="button" className="btn claro" onClick={() => ask(summary)}>
                Conversar com o ateliê
              </button>
              <button type="button" className="btn linha" onClick={copy}>
                <Copy size={18} /> Copiar resumo
              </button>
              <button
                type="button"
                className="elo"
                onClick={() =>
                  giftStore.set({ items: [], occasion: "", message: "" })
                }
              >
                Começar de novo
              </button>
            </div>
            <p role="status">{note}</p>
          </>
        ) : (
          <p>As peças escolhidas aparecem aqui.</p>
        )}
      </div>
    </section>
  );
}
