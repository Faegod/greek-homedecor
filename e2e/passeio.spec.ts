import type { Page } from "@playwright/test";
import { abrir, bruto, dialogo, expect, livres, peca, test, venderUma } from "./ajuda";

const guia = (page: Page) => page.getByRole("complementary", { name: "Conheça seu novo ateliê" });
const passo = (page: Page, n: number) => expect(guia(page)).toContainText(`Passo ${n} de 6`);
const alvo = (page: Page, nome: string) => page.locator(`[data-tour='${nome}']`).first();

/** Começa o passeio pelo convite do resumo (vale no computador e no celular). */
async function comecar(page: Page) {
  await abrir(page, "atelie/resumo");
  await page.getByRole("button", { name: "Começar o passeio" }).click();
  await expect(page).toHaveURL(/#catalogo$/);
  await passo(page, 1);
}

test.describe("passeio guiado", () => {
  test("completa os 6 passos com as ações reais e não altera o estoque guardado", async ({ page }) => {
    // há um estoque guardado de verdade; o treino não pode mexer nele
    await abrir(page, "atelie/pecas");
    await venderUma(page, "Vela Amor Delicado");
    const antes = await bruto(page);
    expect(antes).not.toBeNull();

    await comecar(page);
    // 1. a vitrine: abrir uma peça
    await page.locator("[data-cartao] a").first().click();
    await expect(page).toHaveURL(/#produto\//);
    await expect(guia(page)).toContainText("Cada peça ganha uma página só dela.");
    await guia(page).getByRole("button", { name: "Continuar" }).click();

    // 2. o que está pronto: abrir uma peça (o treino começa de um estoque novo)
    await passo(page, 2);
    await expect(page).toHaveURL(/#atelie\/pecas$/);
    await expect(livres(peca(page, "Vela Amor Delicado"))).toHaveText("2");
    await alvo(page, "peca").click();
    const ficha = page.getByRole("dialog");
    await expect(ficha).toContainText("Tudo sobre a peça em um lugar só.");
    await ficha.getByRole("button", { name: "Continuar" }).click();
    await expect(ficha).toBeHidden();

    // 3. vender uma peça
    await passo(page, 3);
    await alvo(page, "vender").click();
    const venda = dialogo(page, "Vendi uma peça");
    await expect(venda).toContainText("Já veio tudo preenchido. É só tocar em Confirmar venda.");
    await venda.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(venda).toBeHidden();
    await expect(guia(page)).toContainText("Pronto: o estoque já foi atualizado.");
    await expect(livres(peca(page, "Vela Amor Delicado"))).toHaveText("1"); // no treino baixou
    await guia(page).getByRole("button", { name: "Continuar" }).click();

    // 4. o que está acabando
    await passo(page, 4);
    await expect(page).toHaveURL(/#atelie\/materiais$/);
    await alvo(page, "precisa").click();
    await expect(guia(page)).toContainText("Estes também já estão na lista de compras.");
    await expect(page.locator("ul.materiais > li")).toHaveCount(3);
    await guia(page).getByRole("button", { name: "Continuar" }).click();

    // 5. fabricar
    await passo(page, 5);
    await expect(page).toHaveURL(/#atelie\/receitas$/);
    await alvo(page, "fabricar").click();
    const fabrica = dialogo(page, "Fabriquei novas peças");
    await expect(fabrica).toContainText("Veja os materiais conferidos e toque em Confirmar fabricação.");
    await fabrica.getByRole("button", { name: "Confirmar fabricação" }).click();
    await expect(fabrica).toBeHidden();
    await expect(guia(page)).toContainText("Os materiais saíram e as peças novas entraram.");
    await guia(page).getByRole("button", { name: "Continuar" }).click();

    // 6. dinheiro parado
    await passo(page, 6);
    await expect(page).toHaveURL(/#atelie\/parado$/);
    await alvo(page, "parado").click();
    const parada = page.getByRole("dialog");
    await expect(parada).toContainText("Agora você sabe por onde começar a próxima promoção.");
    await parada.getByRole("button", { name: "Continuar" }).click();
    await expect(parada).toBeHidden();

    // fim
    await expect(guia(page).getByRole("heading", { name: "O ateliê é seu." })).toBeVisible();
    await guia(page).getByRole("button", { name: "Abrir o Meu Ateliê" }).click();
    await expect(guia(page)).toHaveCount(0);
    await expect(page).toHaveURL(/#atelie\/resumo$/);

    // nada do treino chegou ao estoque guardado
    expect(await bruto(page)).toBe(antes);
    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, "Vela Amor Delicado"))).toHaveText("1");
  });

  test("sem estoque guardado, o treino não grava nada no navegador", async ({ page }) => {
    await comecar(page);
    for (let n = 1; n <= 6; n++) {
      await passo(page, n);
      await guia(page).getByRole("button", { name: "Pular este passo" }).click();
    }
    await expect(guia(page).getByRole("heading", { name: "O ateliê é seu." })).toBeVisible();
    expect(await bruto(page)).toBeNull();
  });

  test("pular todos os passos chega ao fim e repetir recomeça", async ({ page }) => {
    await comecar(page);
    const rotas = [/#catalogo$/, /#atelie\/pecas$/, /#atelie\/pecas$/, /#atelie\/materiais$/, /#atelie\/receitas$/, /#atelie\/parado$/];
    for (const [i, rota] of rotas.entries()) {
      await passo(page, i + 1);
      await expect(page).toHaveURL(rota);
      await guia(page).getByRole("button", { name: "Pular este passo" }).click();
    }
    await expect(guia(page)).toContainText("O ateliê é seu.");
    await expect(guia(page)).toContainText("O treino não mudou nada no seu estoque.");
    await guia(page).getByRole("button", { name: "Repetir" }).click();
    await passo(page, 1);
    await expect(page).toHaveURL(/#catalogo$/);
  });

  test("sair do passeio fecha o guia e devolve o estoque real", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await venderUma(page, "Vela Amor Delicado");
    const antes = await bruto(page);
    await comecar(page);
    await guia(page).getByRole("button", { name: "Sair do passeio" }).click();
    await expect(guia(page)).toHaveCount(0);
    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, "Vela Amor Delicado"))).toHaveText("1");
    expect(await bruto(page)).toBe(antes);
  });

  test("sair do caminho mostra o aviso e permite voltar ao passo", async ({ page }) => {
    await comecar(page);
    await page.goto("/#sobre");
    await expect(guia(page)).toContainText("Você saiu do caminho do passeio.");
    await guia(page).getByRole("button", { name: "Voltar ao passo 1" }).click();
    await expect(page).toHaveURL(/#catalogo$/);
    await passo(page, 1);
  });

  test("o convite do resumo aparece uma vez e 'Agora não' lembra a escolha", async ({ page }) => {
    await abrir(page, "atelie/resumo");
    await expect(page.locator(".convite-passeio")).toContainText("Conheça seu novo ateliê");
    await page.getByRole("button", { name: "Agora não" }).click();
    await expect(page.getByRole("button", { name: "Começar o passeio" })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Começar o passeio" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
