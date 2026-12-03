// Ajudas compartilhadas pelos testes de interface (e2e/*.spec.ts).
import { test as base, expect, type Locator, type Page } from "@playwright/test";

export const CHAVE = "greek-homedecor.demo.v1";

type Opcoes = { pularAbertura: boolean };
type Fixtures = { erros: string[] };

/**
 * `test` com duas garantias:
 * - a abertura animada da home é pulada (sessionStorage "ghd-abertura"),
 *   exceto quando o teste desliga a opção `pularAbertura`;
 * - `erros` junta console.error e exceções da página para quem quiser conferir.
 */
export const test = base.extend<Opcoes & Fixtures>({
  pularAbertura: [true, { option: true }],
  page: async ({ page, pularAbertura }, use) => {
    if (pularAbertura)
      await page.addInitScript(() => {
        try {
          sessionStorage.setItem("ghd-abertura", "1");
        } catch {
          /* sem sessionStorage */
        }
      });
    await use(page);
  },
  erros: async ({ page }, use) => {
    const erros: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") erros.push("console: " + m.text());
    });
    page.on("pageerror", (e) => erros.push("pageerror: " + e.message));
    await use(erros);
  },
});
export { expect };

/** Abre uma rota (hash) e espera o conteúdo principal. */
export async function abrir(page: Page, rota: string) {
  await page.goto("/#" + rota);
  await expect(page.locator("main")).toBeVisible();
}

/** Estado salvo no navegador (null enquanto nada foi alterado pelo usuário). */
export const estado = (page: Page) =>
  page.evaluate((k) => {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : null;
  }, CHAVE);
export const bruto = (page: Page) =>
  page.evaluate((k) => localStorage.getItem(k), CHAVE);

export const dialogo = (page: Page, nome: string) =>
  page.getByRole("dialog", { name: nome, exact: true });

/** Aviso temporário do painel (role=status). */
export const aviso = (page: Page, texto: string | RegExp) =>
  page.getByRole("status").filter({ hasText: texto });

/** Cartão de uma peça em Peças prontas. */
export const peca = (page: Page, nome: string) =>
  page
    .locator("ul.estoque > li")
    .filter({ has: page.locator("strong", { hasText: new RegExp("^" + escapar(nome) + "$") }) });

/** Cartão de um material em Materiais. */
export const material = (page: Page, nome: string) =>
  page.locator("ul.materiais > li").filter({
    has: page.locator(".material-nome", { hasText: new RegExp("^" + escapar(nome)) }),
  });

export const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Quantidade disponível mostrada no cartão. */
export const livres = (card: Locator) => card.locator(".estoque-n .conta");

/** Abre a ficha de uma peça (janela com o nome dela). */
export async function abrirFicha(page: Page, nome: string) {
  await peca(page, nome).getByRole("button", { name: nome, exact: true }).click();
  const d = dialogo(page, nome);
  await expect(d).toBeVisible();
  return d;
}

/** Vende uma unidade pela lista de peças (Vendi + Confirmar venda). */
export async function venderUma(page: Page, nome: string) {
  await peca(page, nome).getByRole("button", { name: "Vendi: " + nome }).click();
  const d = dialogo(page, "Vendi uma peça");
  await d.getByRole("button", { name: "Confirmar venda" }).click();
  await expect(d).toBeHidden();
}

/** Total mostrado no resumo de vendas/dinheiro parado. */
export const resumoDe = (page: Page, rotulo: string) =>
  page
    .locator(".parado-topo p")
    .filter({ has: page.getByText(rotulo, { exact: true }) })
    .locator("strong");
