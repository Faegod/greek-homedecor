import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const active = document.activeElement as HTMLElement;
    d.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = prev;
      active?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialog-body">
        <div className="dialog-head">
          <h2>{title}</h2>
          <button className="icon" aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Eye({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size * 0.58}
      viewBox="0 0 60 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 17Q30 -12 58 17Q30 46 2 17Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <circle cx="30" cy="17" r="9" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="30" cy="17" r="3.5" fill="currentColor" />
    </svg>
  );
}
