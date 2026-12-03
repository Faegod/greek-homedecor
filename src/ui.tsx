import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { calm } from "./motion";
import { TourDica, tourActive, useTour } from "./tour";

const CloseContext = createContext<() => void>(() => {});
/** Fecha a janela com a animação de saída. */
export const useClose = () => useContext(CloseContext);
export function Dialog({
  title,
  close,
  children,
  className = "",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const hint = tourActive(useTour());
  useEffect(() => {
    const d = ref.current!;
    const active = document.activeElement as HTMLElement | null;
    d.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = prev;
      if (active?.isConnected) active.focus({ preventScroll: true });
    };
  }, []);
  const leave = () => {
    const d = ref.current;
    if (leaving.current || !d) return;
    leaving.current = true;
    if (calm()) return close();
    d.dataset.saindo = "";
    setTimeout(close, 170);
  };
  return (
    <dialog
      ref={ref}
      className={"janela " + className}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        leave();
      }}
      onClick={() =>
        // o botão tocado pode ter saído da tela: o foco não fica perdido
        setTimeout(() => {
          if (document.activeElement === document.body)
            ref.current
              ?.querySelector<HTMLElement>("h2")
              ?.focus({ preventScroll: true });
        }, 60)
      }
      aria-describedby={hint ? "passeio-dica" : undefined}
      onMouseDown={(e) => {
        if (e.target === ref.current) leave();
      }}
    >
      <CloseContext.Provider value={leave}>
        <div className="janela-topo">
          <h2 tabIndex={-1}>{title}</h2>
          <button
            type="button"
            className="redondo"
            aria-label="Fechar"
            onClick={leave}
          >
            <X />
          </button>
        </div>
        <div className="janela-corpo">
          <TourDica />
          {children}
        </div>
      </CloseContext.Provider>
    </dialog>
  );
}
