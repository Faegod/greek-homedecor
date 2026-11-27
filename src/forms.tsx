import { useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { cats } from "./catalog";
import {
  type State,
  type Unit,
  type Product,
  type Material,
  type Ingredient,
  today,
  units,
  family,
  requirements,
  buy,
  movePieces,
  produce,
  log,
  num,
  money,
  total,
  round,
} from "./stock";
export type Mode = { kind: string; id?: string; quantity?: number };
export type Save = (f: (s: State) => void, message: string) => Promise<void>;
export const titles: Record<string, string> = {
  product: "Cadastrei uma peça",
  material: "Cadastrar material",
  editProduct: "Editar peça",
  editMaterial: "Editar material",
  sell: "Vendi uma peça",
  reserve: "Reservar peças",
  release: "Cancelar reserva",
  soldHeld: "Vender peças reservadas",
  buy: "Comprei materiais",
  consume: "Registrar consumo",
  adjust: "Corrigir quantidade",
  produce: "Fabriquei novas peças",
  recipe: "Receita de produto",
  shop: "Adicionar à lista",
  remove: "Excluir peça",
};
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      {label}
      {children}
    </label>
  );
}
function Input({
  name,
  label,
  value = "",
  type = "text",
  required = false,
  step,
  min,
}: {
  name: string;
  label: string;
  value?: string | number;
  type?: string;
  required?: boolean;
  step?: number | string;
  min?: number;
}) {
  return (
    <Field label={label}>
      <input
        name={name}
        defaultValue={value}
        type={type}
        required={required}
        min={min}
        step={step}
        max={type === "date" ? today() : undefined}
      />
    </Field>
  );
}
async function readPhoto(file: File) {
  if (!file.type.startsWith("image/"))
    throw Error("Escolha um arquivo de imagem.");
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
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
export function Form({
  mode,
  s,
  save,
  close,
}: {
  mode: Mode;
  s: State;
  save: Save;
  close: () => void;
}) {
  const k = mode.kind,
    isP = ["product", "editProduct"].includes(k),
    isM = ["material", "editMaterial"].includes(k),
    isMaterial = isM || ["buy", "consume", "adjust", "shop"].includes(k);
  const choices = isMaterial
    ? s.materials
    : s.products.filter((p) => k !== "produce" || s.recipes[p.id]?.length);
  const [id, select] = useState(mode.id || choices[0]?.id || ""),
    [qty, setQty] = useState(String(mode.quantity ?? 1)),
    [error, err] = useState(""),
    [busy, wait] = useState(false),
    [step, go] = useState(1);
  const p = s.products.find((x) => x.id === id),
    m = s.materials.find((x) => x.id === id);
  const [lines, setLines] = useState<Ingredient[]>(
    s.recipes[id]?.map((x) => ({ ...x })) || [],
  );
  const [purchase, setPurchase] = useState(
    String(round((m?.cost || 0) * Number(qty))),
  );
  let needs: ReturnType<typeof requirements> = [];
  if (k === "produce" && Number.isSafeInteger(+qty) && +qty > 0 && id)
    needs = requirements(s, id, +qty);
  const missing = needs.some((r) => r.short > 0);
  const pick = (v: string) => {
    select(v);
    err("");
    if (k === "recipe") setLines(s.recipes[v]?.map((x) => ({ ...x })) || []);
    if (k === "buy")
      setPurchase(
        String(
          round((s.materials.find((x) => x.id === v)?.cost || 0) * Number(qty)),
        ),
      );
  };
  const picker = (
    <Field label={isMaterial ? "Material" : "Peça"}>
      <select value={id} onChange={(e) => pick(e.target.value)} required>
        {choices.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
    </Field>
  );
  const updateLine = (n: number, patch: Partial<Ingredient>) =>
    setLines(lines.map((line, i) => (i === n ? { ...line, ...patch } : line)));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if ((isP || isM) && step === 1) {
      go(2);
      return;
    }
    if (busy) return;
    wait(true);
    err("");
    const f = new FormData(e.currentTarget),
      str = (v: string) => String(f.get(v) || "").trim(),
      number = (v: string) => Number(str(v)),
      n = Number(qty);
    try {
      const file = f.get("photo");
      const image =
        file instanceof File && file.size ? await readPhoto(file) : "";
      await save(
        (st) => {
          const prod = st.products.find((x) => x.id === id),
            mat = st.materials.find((x) => x.id === id);
          if (isP) {
            const editing = k === "editProduct";
            if (editing && !prod) throw Error("A peça foi excluída.");
            const date = str("date"),
              name = str("name");
            if (!name) throw Error("Informe o nome da peça.");
            const data = {
              name,
              category: str("category"),
              image: image || (editing ? prod!.image : ""),
              scent: str("scent"),
              cost: number("cost"),
              price: number("price"),
              date,
              notes: str("notes"),
            };
            if (editing) {
              for (const l of prod!.lots)
                if (l.date === prod!.date) l.date = date;
              Object.assign(prod!, data);
            } else
              st.products.push({
                ...data,
                id: crypto.randomUUID(),
                lots: [{ free: number("free"), held: number("held"), date }],
              });
            log(
              st,
              (editing ? "Peça atualizada · " : "Peça cadastrada · ") + name,
              editing
                ? "1 cadastro"
                : num(number("free") + number("held")) + " un",
            );
          } else if (isM) {
            const editing = k === "editMaterial";
            if (editing && !mat) throw Error("O material foi excluído.");
            const name = str("name");
            if (!name) throw Error("Informe o nome do material.");
            const data = {
              name,
              category: str("category"),
              image: image || (editing ? mat!.image : ""),
              qty: editing ? mat!.qty : number("qty"),
              unit: editing ? mat!.unit : (str("unit") as Unit),
              min: number("min"),
              cost: number("cost"),
              supplier: str("supplier"),
              date: str("date"),
              notes: str("notes"),
            };
            const materialId = editing ? mat!.id : crypto.randomUUID();
            if (editing) Object.assign(mat!, data);
            else st.materials.push({ ...data, id: materialId });
            log(
              st,
              (editing ? "Material atualizado · " : "Material cadastrado · ") +
                name,
              num(data.qty) + " " + data.unit,
              materialId,
            );
          } else if (k === "produce") {
            produce(st, id, n);
          } else if (k === "recipe") {
            if (
              !lines.length ||
              lines.some(
                (l) => !l.id || !Number.isFinite(l.qty) || l.qty <= 0,
              ) ||
              new Set(lines.map((l) => l.id)).size !== lines.length
            )
              throw Error(
                "Use cada material uma vez e informe sua quantidade.",
              );
            st.recipes[id] = lines;
            log(
              st,
              "Receita atualizada · " + prod!.name,
              lines.length + " materiais",
            );
          } else if (k === "shop") {
            if (!st.shopping.includes(id)) st.shopping.push(id);
          } else if (k === "remove") {
            st.products = st.products.filter((x) => x.id !== id);
            delete st.recipes[id];
            log(
              st,
              "Peça excluída · " + prod!.name,
              num(total(prod!, "free") + total(prod!, "held")) + " un",
            );
          } else if (k === "buy") {
            buy(st, mat!, n, Number(purchase));
          } else if (k === "consume" || k === "adjust") {
            if (
              !mat ||
              !Number.isFinite(n) ||
              n < 0 ||
              (k === "consume" && (n === 0 || n > mat.qty))
            )
              throw Error("Confira a quantidade disponível para consumo.");
            const diff = k === "adjust" ? round(n - mat.qty) : -n;
            mat.qty = round(mat.qty + diff);
            log(
              st,
              (k === "adjust"
                ? "Estoque corrigido · "
                : "Material consumido · ") + mat.name,
              num(diff) + " " + mat.unit,
              mat.id,
            );
          } else {
            movePieces(
              prod!,
              n,
              k as "sell" | "reserve" | "release" | "soldHeld",
            );
            log(
              st,
              ({
                sell: "Peças vendidas",
                reserve: "Reserva realizada",
                release: "Reserva cancelada",
                soldHeld: "Reserva vendida",
              }[k] || k) +
                " · " +
                prod!.name,
              n + " un",
            );
          }
        },
        k === "produce"
          ? "Produção registrada. Os dois estoques foram atualizados."
          : k === "shop"
            ? "Material incluído na lista de compras."
            : "Alteração salva no ateliê.",
      );
      close();
    } catch (ex) {
      err(ex instanceof Error ? ex.message : "Não foi possível salvar.");
    } finally {
      wait(false);
    }
  }
  const oldP: Product | undefined = k === "editProduct" ? p : undefined,
    oldM: Material | undefined = k === "editMaterial" ? m : undefined;
  const changeQty = (v: string) => {
    setQty(v);
    if (k === "buy") setPurchase(String(round((m?.cost || 0) * Number(v))));
  };
  return (
    <form onSubmit={submit}>
      {isP || isM ? (
        <>
          <p className="note">
            Etapa {step} de 2 ·{" "}
            {step === 1 ? "Identificação" : "Estoque e valores"}
          </p>
          <div hidden={step !== 1}>
            <Input
              name="name"
              label="Nome"
              value={oldP?.name || oldM?.name}
              required
            />
            {isP ? (
              <>
                <Field label="Categoria">
                  <select name="category" defaultValue={oldP?.category}>
                    {cats.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Input name="scent" label="Fragrância" value={oldP?.scent} />
              </>
            ) : (
              <Input
                name="category"
                label="Categoria"
                value={oldM?.category || "Componentes"}
                required
              />
            )}
            <Field label="Fotografia do dispositivo (opcional)">
              <input type="file" name="photo" accept="image/*" />
            </Field>
            <Input
              name="notes"
              label="Observações"
              value={oldP?.notes || oldM?.notes}
            />
          </div>
          <fieldset
            className="step-fields"
            hidden={step !== 2}
            disabled={step !== 2}
          >
            {isP ? (
              <>
                {!oldP && (
                  <div className="field-row">
                    <Input
                      type="number"
                      name="free"
                      label="Disponíveis"
                      min={0}
                      value={0}
                      required
                    />
                    <Input
                      type="number"
                      name="held"
                      label="Reservadas"
                      min={0}
                      value={0}
                      required
                    />
                  </div>
                )}
                <div className="field-row">
                  <Input
                    name="cost"
                    label="Custo por peça (R$)"
                    value={oldP?.cost.toFixed(2) || 0}
                    min={0}
                    step="any"
                    type="number"
                    required
                  />
                  <Input
                    name="price"
                    label="Preço de venda (R$)"
                    value={oldP?.price || 0}
                    min={0}
                    step=".01"
                    type="number"
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <Field label="Unidade de medida">
                  <select
                    name="unit"
                    disabled={!!oldM}
                    defaultValue={oldM?.unit || "un"}
                  >
                    {units.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </Field>
                <div className="field-row">
                  {!oldM && (
                    <Input
                      name="qty"
                      label="Quantidade disponível"
                      value={0}
                      type="number"
                      step="any"
                      min={0}
                      required
                    />
                  )}
                  <Input
                    name="min"
                    label="Mínimo desejado"
                    value={oldM?.min || 0}
                    type="number"
                    step="any"
                    min={0}
                    required
                  />
                </div>
                <Input
                  name="cost"
                  label="Custo por unidade de medida (R$)"
                  value={oldM?.cost || 0}
                  type="number"
                  step="any"
                  min={0}
                  required
                />
                <Input
                  name="supplier"
                  label="Fornecedor"
                  value={oldM?.supplier}
                />
              </>
            )}
            <Input
              name="date"
              label={isP ? "Data de fabricação" : "Data da compra"}
              type="date"
              value={oldP?.date || oldM?.date || today()}
              required
            />
          </fieldset>
        </>
      ) : k === "remove" ? (
        <p>
          Excluir <strong>{p?.name}</strong> e suas unidades do estoque? O
          histórico das movimentações será preservado.
        </p>
      ) : (
        <>
          {picker}
          {k === "recipe" ? (
            <>
              <p className="note">
                Materiais para uma peça. Quantidades ilustrativas para a
                demonstração.
              </p>
              {lines.map((l, n) => (
                <div key={n} className="ingredient">
                  <Field label="Material">
                    <select
                      value={l.id}
                      onChange={(e) =>
                        updateLine(n, {
                          id: e.target.value,
                          unit: s.materials.find(
                            (x) => x.id === e.target.value,
                          )!.unit,
                        })
                      }
                    >
                      {s.materials.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="field-row">
                    <Field label="Quantidade">
                      <input
                        type="number"
                        step="any"
                        min="0.000001"
                        required
                        value={l.qty || ""}
                        onChange={(e) =>
                          updateLine(n, { qty: +e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Unidade">
                      <select
                        value={l.unit}
                        onChange={(e) =>
                          updateLine(n, { unit: e.target.value as Unit })
                        }
                      >
                        {units
                          .filter(
                            (u) =>
                              family(u) ===
                              family(
                                s.materials.find((x) => x.id === l.id)!.unit,
                              ),
                          )
                          .map((u) => (
                            <option key={u}>{u}</option>
                          ))}
                      </select>
                    </Field>
                    <button
                      type="button"
                      className="icon"
                      aria-label="Remover material da receita"
                      onClick={() => setLines(lines.filter((_, i) => i !== n))}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="secondary"
                disabled={lines.length >= s.materials.length}
                onClick={() => {
                  const next = s.materials.find(
                    (m) => !lines.some((l) => l.id === m.id),
                  );
                  if (next)
                    setLines([
                      ...lines,
                      { id: next.id, qty: 1, unit: next.unit },
                    ]);
                }}
              >
                <Plus size={16} /> Adicionar material
              </button>
            </>
          ) : (
            k !== "shop" && (
              <>
                <Field
                  label={
                    k === "adjust"
                      ? "Quantidade correta em estoque"
                      : "Quantidade" +
                        (isMaterial ? " (" + m?.unit + ")" : " de peças")
                  }
                >
                  <input
                    type="number"
                    min={k === "adjust" ? 0 : isMaterial ? "0.000001" : 1}
                    step={isMaterial ? "any" : 1}
                    value={qty}
                    required
                    onChange={(e) => changeQty(e.target.value)}
                  />
                </Field>
                {k === "buy" && (
                  <Field label="Valor total pago (R$)">
                    <input
                      required
                      type="number"
                      min={0}
                      step="any"
                      value={purchase}
                      onChange={(e) => setPurchase(e.target.value)}
                    />
                  </Field>
                )}
                {k === "produce" ? (
                  <>
                    <h3>Materiais para a produção</h3>
                    {needs.map((r) => (
                      <div className="line" key={r.m.id}>
                        <span>{r.m.name}</span>
                        <b>
                          {num(r.qty)} {r.m.unit}
                          {r.short > 0 && (
                            <small className="red">
                              Faltam {num(r.short)} {r.m.unit}
                            </small>
                          )}
                        </b>
                      </div>
                    ))}
                    <p>
                      Custo estimado{" "}
                      <strong>
                        {money(needs.reduce((v, r) => v + r.cost, 0))}
                      </strong>
                    </p>
                    {missing && (
                      <p role="alert">
                        Reponha os materiais indicados para confirmar.
                      </p>
                    )}
                    {!id && <p>Cadastre uma receita primeiro.</p>}
                  </>
                ) : (
                  <p className="note">
                    {isMaterial
                      ? "Disponível: " +
                        num(m?.qty || 0) +
                        " " +
                        (m?.unit || "")
                      : p
                        ? total(p, "free") +
                          " disponíveis · " +
                          total(p, "held") +
                          " reservadas"
                        : ""}
                  </p>
                )}
              </>
            )
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="form-actions">
        {(isM || isP) && step === 2 && (
          <button type="button" className="secondary" onClick={() => go(1)}>
            Voltar
          </button>
        )}
        <button
          className="btn"
          disabled={
            busy ||
            (!isM && !isP && !id) ||
            (k === "produce" && (missing || !needs.length))
          }
        >
          {busy
            ? "Salvando…"
            : (isP || isM) && step === 1
              ? "Continuar"
              : k === "remove"
                ? "Confirmar exclusão"
                : k === "produce"
                  ? "Confirmar produção"
                  : "Salvar"}
        </button>
      </div>
    </form>
  );
}
