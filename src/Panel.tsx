import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Boxes,
  Calculator,
  Clock,
  Database,
  Flame,
  House,
  Menu,
  Package,
  Plus,
  ShoppingBag,
  ShoppingBasket,
  Undo2,
  X,
} from "lucide-react";
import { Brand, Olho } from "./brand";
import { Form, titles, type Mode, type Save } from "./forms";
import { go } from "./router";
import { change, inSandbox, undo, useStore } from "./store";
import { startTour, useTour, tourActive } from "./tour";
import { Dialog, useClose } from "./ui";
import {
  Compras,
  Dados,
  FichaMaterial,
  FichaPeca,
  Historico,
  Materiais,
  Parado,
  Pecas,
  Preco,
  Receitas,
  Resumo,
  Vendas,
  actions,
  type Confirmacao,
  type Painel,
} from "./painel/Secoes";
import "./painel/painel.css";

const sections = [
  ["resumo", "Início", House],
  ["pecas", "Peças prontas", Package],
  ["materiais", "Materiais", Boxes],
  ["compras", "Lista de compras", ShoppingBasket],
  ["receitas", "Receitas", BookOpen],
  ["vendas", "Vendas", ShoppingBag],
  ["parado", "Dinheiro parado", Flame],
  ["preco", "Calculadora de preço", Calculator],
  ["historico", "Histórico", Clock],
  ["dados", "Guardar e restaurar", Database],
] as const;
const visited = "greek-homedecor.passeio";

function Confirma({ x, say }: { x: Confirmacao; say: (m: string) => void }) {
  const close = useClose();
  const [busy, wait] = useState(false);
  return (
    <>
      <p>{x.text}</p>
      <div className="form-fim dupla">
        <button type="button" className="btn linha" onClick={close}>
          Cancelar
        </button>
        <button
          type="button"
          className={"btn" + (x.danger ? " perigo" : "")}
          disabled={busy}
          onClick={async () => {
            wait(true);
            try {
              await x.run();
            } catch (e) {
              say(e instanceof Error ? e.message : "Não foi possível salvar.");
            }
            close();
          }}
        >
          {x.yes}
        </button>
      </div>
    </>
  );
}
export default function Panel({
  section = "resumo",
  sub,
}: {
  section?: string;
  sub?: string;
}) {
  const s = useStore();
  const tour = useTour();
  const [mode, open] = useState<Mode | null>(null),
    [info, setInfo] = useState(""),
    [sheet, setSheet] = useState<"" | "acoes" | "mais">(""),
    [ask, setAsk] = useState<Confirmacao | null>(null),
    [msg, setMsg] = useState<{ text: string; undo: boolean; n: number } | null>(
      null,
    ),
    [invite, setInvite] = useState(() => {
      try {
        return !localStorage.getItem(visited);
      } catch {
        return true;
      }
    });
  const known = sections.some(([id]) => id === section) ? section : "resumo";
  const closeAll = () => {
    open(null);
    setInfo("");
    setSheet("");
    setAsk(null);
  };
  useEffect(() => {
    closeAll();
    setMsg(null);
    const label = sections.find(([id]) => id === known)?.[1];
    document.title = label + " · Meu Ateliê";
  }, [known, tour.step]);
  const say = useCallback(
    (text: string, canUndo = false) =>
      setMsg((m) => ({ text, undo: canUndo, n: (m?.n ?? 0) + 1 })),
    [],
  );
  useEffect(() => {
    // quem pode desfazer não tem pressa: o aviso só sai quando for fechado
    if (!msg || msg.undo) return;
    const t = setTimeout(() => setMsg(null), 5500);
    return () => clearTimeout(t);
  }, [msg]);
  const save: Save = async (f, message) => {
    await change(f);
    say(message, !inSandbox());
  };
  const c: Painel = {
    s,
    save,
    say,
    invoke: (kind, id, quantity) => {
      setInfo("");
      setSheet("");
      open({ kind, id, quantity });
    },
    show: setInfo,
    goto: (v) => go("atelie/" + v),
  };
  const product = s.products.find((p) => p.id === info),
    material = s.materials.find((m) => m.id === info);
  const dismiss = () => {
    setInvite(false);
    try {
      localStorage.setItem(visited, "visto");
    } catch {
      /* só não lembra na próxima visita */
    }
  };
  const tab = (id: string, label: string, Icon: typeof House) => (
    <a
      href={"#atelie/" + id}
      aria-current={known === id ? "page" : undefined}
      onClick={() => setSheet("")}
    >
      <Icon aria-hidden="true" />
      {label}
    </a>
  );
  return (
    <div className="painel">
      <button
        type="button"
        className="pular"
        onClick={() => document.querySelector<HTMLElement>("main")?.focus()}
      >
        Ir para o conteúdo
      </button>
      <header className="p-cabecalho">
        <Brand href="#atelie" />
        <span className="p-demo">Demonstração<i> com dados fictícios</i></span>
        <a className="elo" href="#inicio">
          <span className="so-largo">Ver a </span>vitrine
        </a>
      </header>
      <div className="p-corpo">
        <aside className="p-lado">
          <nav aria-label="Meu Ateliê">
            {sections.map(([id, label, Icon]) => (
              <a
                key={id}
                href={"#atelie/" + id}
                aria-current={known === id ? "page" : undefined}
              >
                <Icon size={22} aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>
          <button type="button" className="p-passeio" onClick={startTour}>
            <Olho size={30} />
            Conheça seu novo ateliê
          </button>
        </aside>
        <main tabIndex={-1} className="p-trabalho">
          {known === "resumo" && invite && !tourActive(tour) && (
            <div className="convite-passeio no-escuro">
              <Olho size={92} segue />
              <div>
                <p className="convite-titulo">Conheça seu novo ateliê</p>
                <p>
                  Seis passos para experimentar tudo num estoque de treino. Leva
                  poucos minutos e dá para sair quando quiser.
                </p>
              </div>
              <div className="convite-botoes">
                <button
                  type="button"
                  className="btn claro"
                  onClick={() => {
                    dismiss();
                    startTour();
                  }}
                >
                  Começar o passeio
                </button>
                <button type="button" className="elo" onClick={dismiss}>
                  Agora não
                </button>
              </div>
            </div>
          )}
          {known === "resumo" && <Resumo {...c} />}
          {known === "pecas" && <Pecas key={sub} {...c} only={sub} />}
          {known === "materiais" && <Materiais {...c} />}
          {known === "compras" && <Compras {...c} />}
          {known === "receitas" && <Receitas {...c} />}
          {known === "vendas" && <Vendas {...c} />}
          {known === "parado" && <Parado {...c} />}
          {known === "preco" && <Preco {...c} />}
          {known === "historico" && <Historico {...c} />}
          {known === "dados" && <Dados {...c} confirm={setAsk} />}
          {known !== "dados" && (
            <p className="p-rodape">
              Demonstração. Os dados ficam só neste navegador, não são
              sincronizados e podem se perder. Use apenas exemplos.
            </p>
          )}
        </main>
      </div>
      <nav className="p-abas" aria-label="Atalhos">
        {tab("resumo", "Início", House)}
        {tab("pecas", "Peças", Package)}
        <button
          type="button"
          className="p-mais"
          onClick={() => setSheet("acoes")}
        >
          <span>
            <Plus aria-hidden="true" />
          </span>
          Registrar
        </button>
        {tab("materiais", "Materiais", Boxes)}
        <button type="button" onClick={() => setSheet("mais")}>
          <Menu aria-hidden="true" />
          Mais
        </button>
      </nav>
      <div className="p-avisos" role="status" aria-live="polite">
        {msg && (
          <div className="p-aviso" key={msg.n}>
            <Olho size={30} />
            <span>{msg.text}</span>
            {msg.undo && (
              <button
                type="button"
                onClick={() =>
                  say(
                    undo()
                      ? "Pronto, voltou como estava."
                      : "Não dá mais para desfazer.",
                  )
                }
              >
                <Undo2 size={19} aria-hidden="true" /> Desfazer
              </button>
            )}
            {msg.undo && (
              <button
                type="button"
                className="p-aviso-fechar"
                aria-label="Fechar aviso"
                onClick={() => setMsg(null)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
      {sheet === "acoes" && (
        <Dialog title="O que aconteceu?" close={() => setSheet("")}>
          <div className="folha-acoes">
            {actions.map(([id, title, Icon]) => (
              <button key={id} type="button" onClick={() => c.invoke(id)}>
                <Icon aria-hidden="true" />
                {title}
              </button>
            ))}
            <button type="button" onClick={() => c.invoke("consume")}>
              <Flame aria-hidden="true" />
              Usei material
            </button>
          </div>
        </Dialog>
      )}
      {sheet === "mais" && (
        <Dialog title="Meu Ateliê" close={() => setSheet("")}>
          <nav className="folha-acoes" aria-label="Todas as áreas">
            {sections.map(([id, label, Icon]) => (
              <a
                key={id}
                href={"#atelie/" + id}
                aria-current={known === id ? "page" : undefined}
                onClick={() => setSheet("")}
              >
                <Icon aria-hidden="true" />
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setSheet("");
                startTour();
              }}
            >
              <Olho size={26} />
              Conheça seu novo ateliê
            </button>
            <a href="#inicio">
              <House aria-hidden="true" />
              Ver a vitrine
            </a>
          </nav>
        </Dialog>
      )}
      {mode && (
        <Dialog
          key={mode.kind + mode.id}
          title={titles[mode.kind]}
          close={() => open(null)}
        >
          <Form mode={mode} s={s} save={save} open={open} />
        </Dialog>
      )}
      {!mode && product && (
        <Dialog title={product.name} close={() => setInfo("")}>
          <FichaPeca p={product} c={c} />
        </Dialog>
      )}
      {!mode && material && (
        <Dialog title={material.name} close={() => setInfo("")}>
          <FichaMaterial m={material} c={c} />
        </Dialog>
      )}
      {ask && (
        <Dialog title={ask.title} close={() => setAsk(null)}>
          <Confirma x={ask} say={say} />
        </Dialog>
      )}
    </div>
  );
}
