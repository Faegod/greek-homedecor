import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Camera,
  ChevronLeft,
  Image as Picture,
  Minus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { cats, normalize, picture } from "./catalog";
import { DesenhoMaterial } from "./painel/desenhos";
import { change as changeStore } from "./store";
import { tourEvent } from "./tour";
import { useClose } from "./ui";
import {
  type State,
  type Unit,
  type Ingredient,
  type Material,
  type Product,
  adjustPieces,
  amount,
  brNum,
  buy,
  convert,
  family,
  log,
  maxUnits,
  money,
  movePieces,
  num,
  parseNum,
  produce,
  requirements,
  round,
  sell,
  status,
  today,
  total,
  units,
} from "./stock";

export type Mode = { kind: string; id?: string; quantity?: number };
export type Save = (f: (s: State) => void, message: string) => Promise<void>;
export const titles: Record<string, string> = {
  product: "Cadastrei uma peça",
  material: "Novo material",
  editProduct: "Editar peça",
  editMaterial: "Editar material",
  sell: "Vendi uma peça",
  reserve: "Reservei uma peça",
  release: "Liberar reserva",
  soldHeld: "Vendi a peça reservada",
  adjustProduct: "Corrigir estoque",
  buy: "Comprei material",
  consume: "Usei material",
  adjust: "Corrigir quantidade",
  produce: "Fabriquei novas peças",
  recipe: "Receita da peça",
  shop: "Pôr na lista de compras",
  remove: "Excluir peça",
};
const ask: Record<string, string> = {
  sell: "Qual peça você vendeu?",
  soldHeld: "Qual reserva foi vendida?",
  reserve: "Qual peça vai ficar reservada?",
  release: "Qual reserva vai voltar ao estoque?",
  adjustProduct: "Qual peça precisa de correção?",
  produce: "O que você fabricou?",
  recipe: "De qual peça é a receita?",
  buy: "O que você comprou?",
  consume: "Qual material você usou?",
  adjust: "Qual material precisa de correção?",
  shop: "O que falta comprar?",
};
const materialKinds = ["buy", "consume", "adjust", "shop"];
export const plural = (n: number, one: string, many: string) =>
  num(n) + " " + (n === 1 ? one : many);

export function Retrato({
  x,
  size = 64,
}: {
  x: Product | Material;
  size?: number;
}) {
  return (
    <span className="retrato" style={{ width: size, height: size * 1.15 }}>
      {x.image ? (
        <img src={picture(x.image)} alt="" />
      ) : "unit" in x ? (
        <DesenhoMaterial name={x.name} size={size * 0.62} />
      ) : (
        <Picture size={size * 0.4} aria-hidden="true" />
      )}
    </span>
  );
}
export function Quantidade({
  label,
  value,
  set,
  max,
  min = 1,
  step = 1,
  unit,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  max?: number;
  min?: number;
  step?: number;
  unit?: string;
}) {
  const id = useId();
  const n = parseNum(value);
  const bump = (d: number) =>
    set(
      brNum(
        round(
          Math.min(
            max ?? Infinity,
            Math.max(min, (Number.isFinite(n) ? n : 0) + d),
          ),
        ),
      ),
    );
  return (
    <div className="quantidade">
      <label htmlFor={id}>{label}</label>
      <div>
        <button
          type="button"
          className="redondo"
          aria-label={"Diminuir: " + label}
          disabled={!(n > min)}
          onClick={() => bump(-step)}
        >
          <Minus />
        </button>
        <input
          id={id}
          inputMode={unit && unit !== "un" ? "decimal" : "numeric"}
          autoComplete="off"
          value={value}
          onChange={(e) => set(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        {unit && <span className="quantidade-un">{unit}</span>}
        <button
          type="button"
          className="redondo"
          aria-label={"Aumentar: " + label}
          disabled={max !== undefined && n >= max}
          onClick={() => bump(step)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
export function Texto({
  label,
  hint,
  value,
  set,
  money: isMoney,
  number,
  date,
  required,
  area,
  suffix,
}: {
  label: string;
  hint?: string;
  value: string;
  set: (v: string) => void;
  money?: boolean;
  number?: boolean;
  date?: boolean;
  required?: boolean;
  area?: boolean;
  suffix?: string;
}) {
  return (
    <label className="campo">
      <span>{label}</span>
      {area ? (
        <textarea
          value={value}
          maxLength={300}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <span className={isMoney ? "com-real" : suffix ? "com-sufixo" : ""}>
          {isMoney && <i aria-hidden="true">R$</i>}
          <input
            type={date ? "date" : "text"}
            inputMode={isMoney || number ? "decimal" : undefined}
            max={date ? today() : undefined}
            maxLength={date ? undefined : 120}
            autoComplete="off"
            value={value}
            required={required}
            onChange={(e) => set(e.target.value)}
            onFocus={(e) => (isMoney || number) && e.target.select()}
          />
          {suffix && <i aria-hidden="true">{suffix}</i>}
        </span>
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}
async function readPhoto(file: File) {
  if (!file.type.startsWith("image/"))
    throw Error("Escolha um arquivo de imagem.");
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    try {
      await im.decode();
    } catch {
      throw Error("Não foi possível abrir esta imagem. Tente outra foto.");
    }
    const ratio = Math.min(1, 650 / Math.max(im.width, im.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.width * ratio));
    c.height = Math.max(1, Math.round(im.height * ratio));
    c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function Fotografia({
  value,
  set,
  fail,
}: {
  value: string;
  set: (v: string) => void;
  fail: (m: string) => void;
}) {
  const pick = async (f?: File) => {
    if (!f) return;
    try {
      set(await readPhoto(f));
      fail("");
    } catch (e) {
      fail(e instanceof Error ? e.message : "Não foi possível abrir a foto.");
    }
  };
  const file = (capture: boolean) => (
    <input
      type="file"
      accept="image/*"
      capture={capture ? "environment" : undefined}
      className="so-leitor"
      onChange={(e) => {
        void pick(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );
  return (
    <div className="fotografia">
      <span className="retrato">
        {value ? (
          <img src={picture(value)} alt="Fotografia escolhida" />
        ) : (
          <Picture aria-hidden="true" />
        )}
      </span>
      <div>
        <label className="btn linha">
          <Picture size={19} /> Escolher foto
          {file(false)}
        </label>
        <label className="btn linha so-toque">
          <Camera size={19} /> Tirar foto agora
          {file(true)}
        </label>
        {value && (
          <button type="button" className="elo" onClick={() => set("")}>
            Remover a foto
          </button>
        )}
      </div>
    </div>
  );
}
/** Escolha por fotografia, com busca sempre à mão. */
function Escolher({
  list,
  title,
  detail,
  pick,
  empty,
}: {
  list: (Product | Material)[];
  title: string;
  detail: (x: Product | Material) => string;
  pick: (id: string) => void;
  empty: string;
}) {
  const [q, set] = useState("");
  const shown = list.filter((x) =>
    normalize(x.name).includes(normalize(q.trim())),
  );
  return (
    <div className="escolher">
      <h3>{title}</h3>
      {list.length > 4 && (
        <label className="busca">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar pelo nome"
            aria-label="Buscar pelo nome"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      )}
      <ul>
        {shown.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => pick(x.id)}>
              <Retrato x={x} />
              <span>
                {x.name}
                <small>{detail(x)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!shown.length && (
        <p>{list.length ? "Nenhum item com esse nome." : empty}</p>
      )}
    </div>
  );
}
const reasons = [
  "Contei de novo",
  "Quebrou ou estragou",
  "Dei de presente",
  "Uso próprio",
];
type Shared = {
  s: State;
  run: (
    f: (st: State) => void,
    message: string,
    event?: "venda" | "producao",
  ) => Promise<void>;
  busy: boolean;
  alert: ReactNode;
  back: ReactNode;
  fail: (m: string) => void;
};
export function Form({
  mode,
  s,
  save,
  open,
}: {
  mode: Mode;
  s: State;
  save: Save;
  open: (m: Mode) => void;
}) {
  const close = useClose();
  const k = mode.kind;
  const isP = k === "product" || k === "editProduct",
    isM = k === "material" || k === "editMaterial",
    isMaterial = materialKinds.includes(k);
  const [id, select] = useState(mode.id || "");
  const p =
    isMaterial || isM ? undefined : s.products.find((x) => x.id === id);
  const m =
    isMaterial || isM ? s.materials.find((x) => x.id === id) : undefined;
  const [error, err] = useState("");
  const [busy, wait] = useState(false);
  const alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) alertRef.current?.scrollIntoView({ block: "nearest" });
  }, [error]);
  const run: Shared["run"] = async (change, message, event) => {
    if (busy) return;
    wait(true);
    err("");
    try {
      await save(change, message);
      if (event) tourEvent(event);
      close();
    } catch (ex) {
      err(ex instanceof Error ? ex.message : "Não foi possível salvar.");
      wait(false);
    }
  };
  if (!isP && !isM && !p && !m) {
    const held = k === "release" || k === "soldHeld";
    const lists: Record<string, (Product | Material)[]> = {
      sell: s.products.filter((x) => total(x, "free") > 0),
      reserve: s.products.filter((x) => total(x, "free") > 0),
      release: s.products.filter((x) => total(x, "held") > 0),
      soldHeld: s.products.filter((x) => total(x, "held") > 0),
      produce: s.products.filter((x) => s.recipes[x.id]?.length),
      consume: s.materials.filter((x) => x.qty > 0),
      shop: s.materials.filter(
        (x) => !s.shopping.includes(x.id) && x.qty > x.min,
      ),
    };
    return (
      <Escolher
        title={ask[k] || "Escolha"}
        list={lists[k] || (isMaterial ? s.materials : s.products)}
        empty={
          held
            ? "Nenhuma peça reservada no momento."
            : k === "produce"
              ? "Cadastre a receita de uma peça primeiro."
              : "Nada para mostrar aqui agora."
        }
        detail={(x) =>
          "unit" in x
            ? num(x.qty) + " " + x.unit + " · " + status(x)
            : held
              ? plural(total(x, "held"), "reservada", "reservadas")
              : k === "produce"
                ? "dá para fazer " + maxUnits(s, x.id)
                : plural(total(x, "free"), "disponível", "disponíveis")
        }
        pick={select}
      />
    );
  }
  const shared: Shared = {
    s,
    run,
    busy,
    fail: err,
    alert: error && (
      <p ref={alertRef} role="alert" className="erro">
        {error}
      </p>
    ),
    back: !mode.id && !isP && !isM && (
      <button
        type="button"
        className="elo voltar"
        onClick={() => {
          select("");
          err("");
        }}
      >
        <ChevronLeft size={18} /> Escolher outro
      </button>
    ),
  };
  if (isP)
    return (
      <FormPeca {...shared} p={s.products.find((x) => x.id === mode.id)} />
    );
  if (isM) return <FormMaterial {...shared} m={m} />;
  if (m)
    return <FormMovMaterial {...shared} m={m} k={k} quantity={mode.quantity} />;
  if (!p) return null;
  if (k === "remove") return <Excluir {...shared} p={p} close={close} />;
  if (k === "recipe") return <FormReceita {...shared} p={p} />;
  if (k === "produce")
    return (
      <FormFabricar {...shared} p={p} quantity={mode.quantity} open={open} />
    );
  if (k === "adjustProduct") return <FormAjuste {...shared} p={p} />;
  return <FormVenda {...shared} p={p} k={k} />;
}
function Cabeca({
  x,
  children,
}: {
  x: Product | Material;
  children: ReactNode;
}) {
  return (
    <div className="form-cabeca">
      <Retrato x={x} size={84} />
      <div>
        <strong>{x.name}</strong>
        <span>{children}</span>
      </div>
    </div>
  );
}
const stop = (f: () => void) => (e: FormEvent) => {
  e.preventDefault();
  f();
};
function Confirmar({
  busy,
  children,
  disabled,
}: {
  busy: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="form-fim">
      <button className="btn" disabled={busy || disabled}>
        {busy ? "Guardando…" : children}
      </button>
    </div>
  );
}
function FormVenda({
  p,
  k,
  run,
  busy,
  alert,
  back,
}: Shared & { p: Product; k: string }) {
  const selling = k === "sell" || k === "soldHeld",
    from = k === "release" || k === "soldHeld" ? "held" : "free";
  const max = total(p, from);
  const [qty, setQty] = useState("1"),
    [value, setValue] = useState<string | null>(null),
    [date, setDate] = useState(today()),
    [note, setNote] = useState("");
  const n = parseNum(qty);
  const amount =
    value ?? brNum(round(p.price * (Number.isFinite(n) ? n : 0)), 2);
  const submit = () =>
    run(
      (st) => {
        if (selling)
          return sell(st, p.id, n, parseNum(amount), {
            date,
            note: note.trim(),
            held: k === "soldHeld",
          });
        const now = st.products.find((x) => x.id === p.id);
        if (!now) throw Error("A peça foi excluída.");
        movePieces(now, n, k as "reserve" | "release");
        log(
          st,
          (k === "reserve" ? "Reserva realizada" : "Reserva liberada") +
            " · " +
            p.name,
          n + " un",
          undefined,
          {
            kind: "reserva",
            productId: p.id,
            note: note.trim() || undefined,
          },
        );
      },
      selling
        ? `Venda registrada: ${p.name}.`
        : k === "reserve"
          ? `Reservado: ${p.name}.`
          : `${p.name} voltou ao estoque.`,
      k === "sell" ? "venda" : undefined,
    );
  return (
    <form onSubmit={stop(submit)}>
      {back}
      <Cabeca x={p}>
        {from === "free"
          ? plural(max, "disponível", "disponíveis")
          : plural(max, "reservada", "reservadas")}
      </Cabeca>
      <Quantidade
        label="Quantas peças?"
        value={qty}
        set={setQty}
        max={max}
      />
      {selling && (
        <Texto
          label="Valor recebido pela venda"
          money
          value={amount}
          set={setValue}
        />
      )}
      {k === "reserve" && (
        <Texto
          label="Para lembrar (opcional)"
          value={note}
          set={setNote}
          hint="Na demonstração, não use nomes de clientes reais."
        />
      )}
      {selling && (
        <details className="mais">
          <summary>Data e observação</summary>
          <Texto
            label="Data da venda"
            date
            value={date}
            set={setDate}
            required
          />
          <Texto label="Observação" value={note} set={setNote} />
        </details>
      )}
      {alert}
      <Confirmar busy={busy}>
        {selling
          ? "Confirmar venda"
          : k === "reserve"
            ? "Confirmar reserva"
            : "Liberar reserva"}
      </Confirmar>
    </form>
  );
}
function FormAjuste({ p, run, busy, alert, back }: Shared & { p: Product }) {
  const now = total(p, "free");
  const [qty, setQty] = useState(String(now)),
    [why, setWhy] = useState("");
  return (
    <form
      onSubmit={stop(() =>
        run(
          (st) => adjustPieces(st, p.id, parseNum(qty), why),
          "Estoque corrigido.",
        ),
      )}
    >
      {back}
      <Cabeca x={p}>
        O sistema mostra {plural(now, "disponível", "disponíveis")}
      </Cabeca>
      <Quantidade
        label="Quantas você tem de verdade?"
        value={qty}
        set={setQty}
        min={0}
      />
      <div className="campo">
        <span>Por que mudou?</span>
        <div className="chips" role="group" aria-label="Motivos">
          {reasons.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={why === r}
              onClick={() => setWhy(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <Texto label="Ou escreva o motivo" value={why} set={setWhy} />
      {alert}
      <Confirmar busy={busy}>Guardar correção</Confirmar>
    </form>
  );
}
function FormMovMaterial({
  m,
  k,
  quantity,
  run,
  busy,
  alert,
  back,
}: Shared & { m: Material; k: string; quantity?: number }) {
  const [qty, setQty] = useState(
    k === "adjust" ? brNum(m.qty) : brNum(quantity ?? 1),
  );
  const [value, setValue] = useState<string | null>(null);
  const [unit, setUnit] = useState<Unit>(m.unit);
  const [date, setDate] = useState(today());
  const [why, setWhy] = useState("");
  const n = parseNum(qty);
  const inUnit = Number.isFinite(n) ? convert(n, unit, m.unit) : NaN;
  const paid =
    value ??
    brNum(round(m.cost * (Number.isFinite(inUnit) ? inUnit : 0)), 2);
  const same = units.filter((u) => family(u) === family(m.unit));
  const step =
    unit === "kg" || unit === "L" ? 0.1 : unit === "un" ? 1 : 10;
  const submit = () =>
    run(
      (st) => {
        const x = st.materials.find((y) => y.id === m.id);
        if (!x) throw Error("Este material não existe mais.");
        if (
          !Number.isFinite(inUnit) ||
          inUnit < 0 ||
          (k !== "adjust" && inUnit === 0)
        )
          throw Error("Informe uma quantidade maior que zero.");
        if (k === "buy") {
          if (date > today())
            throw Error("A data da compra não pode ser no futuro.");
          return buy(st, x, inUnit, parseNum(paid), date || today());
        }
        if (k === "shop") {
          if (!st.shopping.includes(x.id)) st.shopping.push(x.id);
          st.wish[x.id] = inUnit;
          return;
        }
        if (k === "consume" && inUnit > x.qty)
          throw Error(`Você só tem ${num(x.qty)} ${x.unit} de ${x.name}.`);
        const diff = k === "adjust" ? round(inUnit - x.qty) : -inUnit;
        if (!diff) throw Error("Esta já é a quantidade registrada.");
        x.qty = round(x.qty + diff);
        log(
          st,
          (k === "adjust" ? "Estoque corrigido · " : "Material consumido · ") +
            x.name,
          (diff > 0 ? "+" : "−") + num(Math.abs(diff)) + " " + x.unit,
          x.id,
          {
            kind: k === "adjust" ? "ajuste" : "consumo",
            note: why.trim() || undefined,
          },
        );
      },
      k === "buy"
        ? `${m.name}: compra guardada no estoque.`
        : k === "shop"
          ? `${m.name} está na lista de compras.`
          : `${m.name}: quantidade atualizada.`,
    );
  return (
    <form onSubmit={stop(submit)}>
      {back}
      <Cabeca x={m}>
        Você tem {num(m.qty)} {m.unit}
      </Cabeca>
      <Quantidade
        label={
          {
            buy: "Quanto você comprou?",
            consume: "Quanto você usou?",
            adjust: "Quanto você tem de verdade?",
            shop: "Quanto quer comprar?",
          }[k]!
        }
        value={qty}
        set={setQty}
        min={k !== "adjust" && unit === "un" ? 1 : 0}
        step={step}
        unit={unit}
      />
      {same.length > 1 && (
        <div className="chips" role="group" aria-label="Medida">
          {same.map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={u === unit}
              onClick={() => {
                if (Number.isFinite(n)) setQty(brNum(convert(n, unit, u)));
                setUnit(u);
              }}
            >
              em {u}
            </button>
          ))}
        </div>
      )}
      {k === "buy" && (
        <>
          <Texto
            label="Valor total pago"
            money
            value={paid}
            set={setValue}
          />
          <details className="mais">
            <summary>Data da compra</summary>
            <Texto label="Data" date value={date} set={setDate} required />
          </details>
        </>
      )}
      {(k === "consume" || k === "adjust") && (
        <Texto label="Motivo (opcional)" value={why} set={setWhy} />
      )}
      {alert}
      <Confirmar busy={busy}>
        {
          {
            buy: "Guardar no estoque",
            consume: "Registrar uso",
            adjust: "Guardar correção",
            shop: "Pôr na lista",
          }[k]
        }
      </Confirmar>
    </form>
  );
}
function FormFabricar({
  s,
  p,
  quantity,
  run,
  busy,
  alert,
  back,
  open,
  fail,
}: Shared & { p: Product; quantity?: number; open: (m: Mode) => void }) {
  const max = maxUnits(s, p.id);
  const [qty, setQty] = useState(String(quantity ?? 1));
  const [sent, setSent] = useState(false);
  const n = parseNum(qty);
  const needs = useMemo(() => {
    try {
      return requirements(s, p.id, n);
    } catch {
      return [];
    }
  }, [s, p.id, n]);
  const short = needs.filter((r) => r.short > 0);
  const cost = needs.reduce((v, r) => v + r.cost, 0);
  if (!s.recipes[p.id]?.length)
    return (
      <div className="form-solto">
        {back}
        <Cabeca x={p}>Esta peça ainda não tem receita</Cabeca>
        <button
          type="button"
          className="btn"
          onClick={() => open({ kind: "recipe", id: p.id })}
        >
          Cadastrar a receita
        </button>
      </div>
    );
  const toList = async () => {
    try {
      await changeStore((st) => {
        for (const r of short) {
          if (!st.shopping.includes(r.m.id)) st.shopping.push(r.m.id);
          st.wish[r.m.id] = Math.max(
            st.wish[r.m.id] || 0,
            r.m.unit === "un" ? Math.ceil(r.short) : r.short,
          );
        }
      }, false);
      setSent(true);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  };
  return (
    <form
      onSubmit={stop(() =>
        run(
          (st) => produce(st, p.id, n),
          `${plural(n, "peça nova", "peças novas")}: ${p.name}.`,
          "producao",
        ),
      )}
    >
      {back}
      <Cabeca x={p}>Com o que você tem, dá para fazer {num(max)}</Cabeca>
      <Quantidade
        label="Quantas peças?"
        value={qty}
        set={(v) => {
          setQty(v);
          setSent(false);
        }}
      />
      <h3>Materiais conferidos</h3>
      {!needs.length && <p>Informe um número inteiro de peças.</p>}
      <ul className="conferidos">
        {needs.map((r) => (
          <li key={r.m.id} className={r.short > 0 ? "falta" : ""}>
            <DesenhoMaterial name={r.m.name} size={34} />
            <span>
              {r.m.name}
              <small>
                {r.short > 0
                  ? `faltam ${amount(r.short, r.m.unit)}`
                  : `sobram ${amount(round(r.m.qty - r.qty), r.m.unit)}`}
              </small>
              <i className="barra" aria-hidden="true">
                <b
                  style={{
                    transform: `scaleX(${r.qty > 0 ? Math.min(1, r.m.qty / r.qty) : 1})`,
                  }}
                />
              </i>
            </span>
            <b>{amount(r.qty, r.m.unit)}</b>
          </li>
        ))}
      </ul>
      <p className="soma">
        Custo estimado <strong>{money(cost)}</strong>
        <small>
          {n > 0 && money(cost / n) + " por peça · "}receita fictícia, só para
          demonstração
        </small>
      </p>
      {short.length > 0 && (
        <div className="aviso" role="alert">
          <p>
            Faltam materiais para esta quantidade.
            {max > 0 && ` Agora você consegue fazer ${num(max)}.`}
          </p>
          <button
            type="button"
            className="btn linha"
            disabled={sent}
            onClick={toList}
          >
            {sent
              ? "Já está na lista de compras"
              : "Pôr o que falta na lista de compras"}
          </button>
        </div>
      )}
      {alert}
      <Confirmar busy={busy} disabled={short.length > 0 || !needs.length}>
        Confirmar fabricação
      </Confirmar>
    </form>
  );
}
function FormReceita({
  s,
  p,
  run,
  busy,
  alert,
  back,
}: Shared & { p: Product }) {
  const [lines, setLines] = useState<
    { id: string; qty: string; unit: Unit }[]
  >(() => s.recipes[p.id]?.map((l) => ({ ...l, qty: brNum(l.qty) })) || []);
  const set = (n: number, patch: Partial<(typeof lines)[number]>) =>
    setLines(lines.map((l, i) => (i === n ? { ...l, ...patch } : l)));
  const unused = s.materials.filter((m) => !lines.some((l) => l.id === m.id));
  const cost = lines.reduce((v, l) => {
    const m = s.materials.find((x) => x.id === l.id),
      q = parseNum(l.qty);
    return m && Number.isFinite(q)
      ? v + convert(q, l.unit, m.unit) * m.cost
      : v;
  }, 0);
  const submit = () =>
    run((st) => {
      const recipe: Ingredient[] = lines.map((l) => ({
        id: l.id,
        unit: l.unit,
        qty: parseNum(l.qty),
      }));
      if (!recipe.length) throw Error("Inclua pelo menos um material.");
      if (recipe.some((l) => !Number.isFinite(l.qty) || l.qty <= 0))
        throw Error("Informe a quantidade de cada material.");
      if (new Set(recipe.map((l) => l.id)).size !== recipe.length)
        throw Error("Use cada material uma vez só.");
      st.recipes[p.id] = recipe;
      log(
        st,
        "Receita atualizada · " + p.name,
        recipe.length + " materiais",
        undefined,
        { kind: "cadastro", productId: p.id },
      );
    }, "Receita guardada.");
  return (
    <form onSubmit={stop(submit)}>
      {back}
      <Cabeca x={p}>O que vai em uma peça</Cabeca>
      <p className="nota">
        Quantidades fictícias, só para mostrar como funciona. Não são instruções
        de fabricação.
      </p>
      <ul className="receita-linhas">
        {lines.map((l, n) => {
          const m = s.materials.find((x) => x.id === l.id);
          return (
            <li key={l.id}>
              <DesenhoMaterial name={m?.name || ""} size={34} />
              <strong>{m?.name || "Material"}</strong>
              <input
                className="entrada"
                inputMode="decimal"
                aria-label={"Quantidade de " + m?.name}
                value={l.qty}
                onFocus={(e) => e.target.select()}
                onChange={(e) => set(n, { qty: e.target.value })}
              />
              <select
                className="entrada"
                aria-label={"Medida de " + m?.name}
                value={l.unit}
                onChange={(e) => set(n, { unit: e.target.value as Unit })}
              >
                {units
                  .filter((u) => m && family(u) === family(m.unit))
                  .map((u) => (
                    <option key={u}>{u}</option>
                  ))}
              </select>
              <button
                type="button"
                className="redondo"
                aria-label={"Tirar " + m?.name}
                onClick={() => setLines(lines.filter((_, i) => i !== n))}
              >
                <Trash2 size={20} />
              </button>
            </li>
          );
        })}
      </ul>
      {unused.length > 0 && (
        <label className="campo">
          <span>Incluir material</span>
          <select
            value=""
            onChange={(e) => {
              const m = s.materials.find((x) => x.id === e.target.value);
              if (!m) return;
              const unit =
                m.unit === "kg" ? "g" : m.unit === "L" ? "ml" : m.unit;
              setLines([...lines, { id: m.id, qty: "", unit }]);
            }}
          >
            <option value="">Escolher…</option>
            {unused.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="soma">
        Custo estimado por peça <strong>{money(cost)}</strong>
      </p>
      {alert}
      <Confirmar busy={busy}>Guardar receita</Confirmar>
    </form>
  );
}
function Passos({ step }: { step: number }) {
  return (
    <p className="passos">
      <i className="on" />
      <i className={step === 2 ? "on" : ""} />
      Etapa {step} de 2
    </p>
  );
}
const need = (v: string, what: string) => {
  const n = parseNum(v);
  if (!Number.isFinite(n) || n < 0)
    throw Error("Confira o campo “" + what + "”.");
  return n;
};
const whole = (v: string, what: string) => {
  const n = need(v, what);
  if (!Number.isInteger(n))
    throw Error("Use um número inteiro em “" + what + "”.");
  return n;
};
function FormPeca({ p, run, busy, alert, fail }: Shared & { p?: Product }) {
  const [step, go] = useState(1);
  const [f, put] = useState({
    name: p?.name || "",
    category: p?.category || cats[0],
    image: p?.image || "",
    scent: p?.scent || "",
    notes: p?.notes || "",
    free: "1",
    held: "0",
    cost: p ? brNum(p.cost, 2) : "",
    price: p ? brNum(p.price, 2) : "",
    date: p?.date || today(),
  });
  const set = (k: keyof typeof f) => (v: string) =>
    put((x) => ({ ...x, [k]: v }));
  const submit = () => {
    if (step === 1) {
      fail(f.name.trim() ? "" : "Escreva o nome da peça.");
      if (f.name.trim()) go(2);
      return;
    }
    const name = f.name.trim();
    void run(
      (st) => {
        if (f.date > today())
          throw Error("A data de fabricação não pode ser no futuro.");
        const data = {
          name,
          category: f.category,
          image: f.image,
          scent: f.scent.trim(),
          notes: f.notes.trim(),
          cost: f.cost.trim() ? need(f.cost, "Quanto custou fazer") : 0,
          price: need(f.price, "Preço de venda"),
          date: f.date,
        };
        if (p) {
          const old = st.products.find((x) => x.id === p.id);
          if (!old) throw Error("A peça foi excluída.");
          for (const l of old.lots) if (l.date === old.date) l.date = f.date;
          // o campo mostra centavos; sem edição, mantém o custo exato
          if (f.cost === brNum(p.cost, 2)) data.cost = old.cost;
          Object.assign(old, data);
          log(st, "Peça atualizada · " + name, "1 cadastro", undefined, {
            kind: "cadastro",
            productId: p.id,
          });
          return;
        }
        const id = crypto.randomUUID(),
          free = whole(f.free, "Quantas estão prontas"),
          held = whole(f.held, "Já reservadas");
        st.products.unshift({
          ...data,
          id,
          lots: free + held ? [{ free, held, date: f.date }] : [],
        });
        log(
          st,
          "Peça cadastrada · " + name,
          "+" + (free + held) + " un",
          undefined,
          { kind: "cadastro", productId: id },
        );
      },
      p ? "Peça atualizada." : `${name} entrou no estoque.`,
    );
  };
  return (
    <form onSubmit={stop(submit)}>
      <Passos step={step} />
      {step === 1 ? (
        <>
          <Fotografia value={f.image} set={set("image")} fail={fail} />
          <Texto
            label="Nome da peça"
            value={f.name}
            set={set("name")}
            required
          />
          <label className="campo">
            <span>Tipo</span>
            <select
              value={f.category}
              onChange={(e) => set("category")(e.target.value)}
            >
              {[...new Set([f.category, ...cats])].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <>
          {!p && (
            <Quantidade
              label="Quantas estão prontas?"
              value={f.free}
              set={set("free")}
              min={0}
            />
          )}
          <Texto
            label="Preço de venda"
            money
            value={f.price}
            set={set("price")}
            required
          />
          <Texto
            label="Quanto custou fazer (opcional)"
            money
            value={f.cost}
            set={set("cost")}
            hint="Custo de uma peça. Pode ser uma estimativa."
          />
          <details className="mais">
            <summary>Mais detalhes</summary>
            <Texto label="Fragrância" value={f.scent} set={set("scent")} />
            {!p && (
              <Quantidade
                label="Já reservadas"
                value={f.held}
                set={set("held")}
                min={0}
              />
            )}
            <Texto
              label="Data de fabricação"
              date
              value={f.date}
              set={set("date")}
              required
            />
            <Texto
              label="Observações"
              area
              value={f.notes}
              set={set("notes")}
            />
          </details>
        </>
      )}
      {alert}
      {step === 2 && (
        <button
          type="button"
          className="elo voltar"
          onClick={() => {
            fail("");
            go(1);
          }}
        >
          <ChevronLeft size={18} /> Voltar
        </button>
      )}
      <Confirmar busy={busy}>
        {step === 1 ? "Continuar" : p ? "Guardar alterações" : "Cadastrar peça"}
      </Confirmar>
    </form>
  );
}
const measures = [
  ["un", "unidades"],
  ["g", "gramas"],
  ["kg", "quilos"],
  ["ml", "mililitros"],
  ["L", "litros"],
] as const;
function FormMaterial({
  s,
  m,
  run,
  busy,
  alert,
  fail,
}: Shared & { m?: Material }) {
  const [step, go] = useState(1);
  const groups = useMemo(
    () => [...new Set(s.materials.map((x) => x.category))],
    [s],
  );
  const [f, put] = useState({
    name: m?.name || "",
    category: m?.category || groups[0] || "Componentes",
    image: m?.image || "",
    notes: m?.notes || "",
    qty: "1",
    unit: (m?.unit || "un") as Unit,
    min: m ? brNum(m.min) : "1",
    cost: m ? brNum(m.cost, 4) : "",
    supplier: m?.supplier || "",
    date: m?.date || today(),
  });
  const set = (k: keyof typeof f) => (v: string) =>
    put((x) => ({ ...x, [k]: v }));
  const submit = () => {
    if (step === 1) {
      fail(f.name.trim() ? "" : "Escreva o nome do material.");
      if (f.name.trim()) go(2);
      return;
    }
    const name = f.name.trim();
    void run(
      (st) => {
        if (f.date > today())
          throw Error("A data da compra não pode ser no futuro.");
        const data = {
          name,
          category: f.category,
          image: f.image,
          notes: f.notes.trim(),
          supplier: f.supplier.trim(),
          date: f.date,
          min: need(f.min, "Avisar quando chegar em"),
          cost: f.cost.trim() ? need(f.cost, "Custo") : 0,
        };
        if (m) {
          const old = st.materials.find((x) => x.id === m.id);
          if (!old) throw Error("O material foi excluído.");
          if (f.cost === brNum(m.cost, 4)) data.cost = old.cost;
          Object.assign(old, data);
          log(st, "Material atualizado · " + name, "1 cadastro", m.id, {
            kind: "cadastro",
          });
          return;
        }
        const id = crypto.randomUUID(),
          qty = need(f.qty, "Quanto você tem");
        st.materials.unshift({ ...data, id, qty, unit: f.unit });
        log(
          st,
          "Material cadastrado · " + name,
          "+" + num(qty) + " " + f.unit,
          id,
          { kind: "cadastro" },
        );
      },
      m ? "Material atualizado." : `${name} entrou no estoque.`,
    );
  };
  return (
    <form onSubmit={stop(submit)}>
      <Passos step={step} />
      {step === 1 ? (
        <>
          <Fotografia value={f.image} set={set("image")} fail={fail} />
          <Texto
            label="Nome do material"
            value={f.name}
            set={set("name")}
            required
          />
          <label className="campo">
            <span>Grupo</span>
            <select
              value={f.category}
              onChange={(e) => set("category")(e.target.value)}
            >
              {[...new Set([f.category, ...groups])].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {!m && (
            <div className="campo">
              <span>Como você mede?</span>
              <div className="chips" role="group" aria-label="Medida">
                {measures.map(([u, l]) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={f.unit === u}
                    onClick={() => set("unit")(u)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {!m && (
            <Quantidade
              label="Quanto você tem?"
              value={f.qty}
              set={set("qty")}
              min={0}
              unit={f.unit}
            />
          )}
          <Quantidade
            label="Avisar quando chegar em"
            value={f.min}
            set={set("min")}
            min={0}
            unit={f.unit}
          />
          <Texto
            label={`Custo por ${f.unit} (opcional)`}
            money
            value={f.cost}
            set={set("cost")}
          />
          <details className="mais">
            <summary>Mais detalhes</summary>
            <Texto
              label="Fornecedor"
              value={f.supplier}
              set={set("supplier")}
            />
            <Texto
              label="Data da compra"
              date
              value={f.date}
              set={set("date")}
              required
            />
            <Texto
              label="Observações"
              area
              value={f.notes}
              set={set("notes")}
            />
          </details>
        </>
      )}
      {alert}
      {step === 2 && (
        <button
          type="button"
          className="elo voltar"
          onClick={() => {
            fail("");
            go(1);
          }}
        >
          <ChevronLeft size={18} /> Voltar
        </button>
      )}
      <Confirmar busy={busy}>
        {step === 1
          ? "Continuar"
          : m
            ? "Guardar alterações"
            : "Cadastrar material"}
      </Confirmar>
    </form>
  );
}
function Excluir({
  p,
  run,
  busy,
  alert,
  close,
}: Shared & { p: Product; close: () => void }) {
  const n = total(p, "free") + total(p, "held");
  return (
    <form
      onSubmit={stop(() =>
        run((st) => {
          st.products = st.products.filter((x) => x.id !== p.id);
          delete st.recipes[p.id];
          log(st, "Peça excluída · " + p.name, "−" + n + " un", undefined, {
            kind: "ajuste",
          });
        }, `${p.name} foi excluída.`),
      )}
    >
      <Cabeca x={p}>{plural(n, "peça no estoque", "peças no estoque")}</Cabeca>
      <p>
        A peça e suas unidades saem do estoque. As vendas e o histórico continuam
        guardados.
      </p>
      {alert}
      <div className="form-fim dupla">
        <button type="button" className="btn linha" onClick={close}>
          Não excluir
        </button>
        <button className="btn perigo" disabled={busy}>
          Excluir peça
        </button>
      </div>
    </form>
  );
}
