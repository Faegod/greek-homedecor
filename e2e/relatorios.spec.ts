import { abrir, dialogo, expect, resumoDe, test } from "./ajuda";

test.describe("ateliê: vendas", () => {
  test("o resumo de vendas muda por período e depois de vender", async ({ page }) => {
    await abrir(page, "atelie/vendas");
    const periodo = (n: string) => page.getByRole("group", { name: "Período" }).getByRole("button", { name: n });
    // seed: vendas há 2 e 5 dias (141), 8, 15 e 24 dias (279 a mais)
    await expect(periodo("30 dias")).toHaveAttribute("aria-pressed", "true");
    await expect(resumoDe(page, "Entrou")).toHaveText(/R\$\s*420,00/);
    await periodo("7 dias").click();
    await expect(resumoDe(page, "Entrou")).toHaveText(/R\$\s*141,00/);
    await expect(resumoDe(page, "Custou para fazer")).toHaveText(/R\$\s*48,00/);
    await expect(resumoDe(page, "Diferença")).toHaveText(/R\$\s*93,00/);
    await expect(page.getByText("3 peças vendidas")).toBeVisible();
    await periodo("Tudo").click();
    await expect(resumoDe(page, "Entrou")).toHaveText(/R\$\s*420,00/);

    await periodo("7 dias").click();
    await page.getByRole("button", { name: "Vendi uma peça" }).click();
    const d = dialogo(page, "Vendi uma peça");
    await d.getByRole("button", { name: /Vela Amor Delicado/ }).click();
    await d.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(d).toBeHidden();

    await expect(resumoDe(page, "Entrou")).toHaveText(/R\$\s*176,00/);
    await expect(resumoDe(page, "Custou para fazer")).toHaveText(/R\$\s*60,00/);
    await expect(resumoDe(page, "Diferença")).toHaveText(/R\$\s*116,00/);
    await expect(page.getByText("4 peças vendidas")).toBeVisible();
    await expect(page.locator(".dias section").first().getByRole("heading")).toHaveText("Hoje");
    await expect(page.locator(".dias section").first()).toContainText("Vela Amor Delicado");
  });

  test("venda com data passada entra no período de 30 dias, não no de 7", async ({ page }) => {
    const data = await page.evaluate(() => {
      const d = new Date();
      d.setDate(d.getDate() - 10);
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
    });
    await abrir(page, "atelie/vendas");
    await page.getByRole("button", { name: "Vendi uma peça" }).click();
    const d = dialogo(page, "Vendi uma peça");
    await d.getByRole("button", { name: /Vela Amor Delicado/ }).click();
    await d.getByText("Data e observação").click();
    await d.getByLabel("Data da venda").fill(data);
    await d.getByLabel("Observação").fill("encomenda antiga");
    await d.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(d).toBeHidden();
    await expect(resumoDe(page, "Entrou")).toHaveText(/R\$\s*455,00/);
    await page.getByRole("group", { name: "Período" }).getByRole("button", { name: "7 dias" }).click();
    await expect(resumoDe(page, "Entrou")).toHaveText(/R\$\s*141,00/);
    await page.getByRole("group", { name: "Período" }).getByRole("button", { name: "30 dias" }).click();
    await expect(page.locator(".vendas li").filter({ hasText: "encomenda antiga" })).toBeVisible();
  });
});

test.describe("ateliê: calculadora de preço", () => {
  test("margem sobre a venda e acréscimo sobre o custo dão preços diferentes", async ({ page }) => {
    await abrir(page, "atelie/preco");
    const total = page.locator(".preco-total strong");
    const nota = page.locator(".preco-conta .nota");
    // custo padrão: 12 + 3 + 1,50 + 10 = 26,50 com 40%
    await expect(page.getByRole("button", { name: /Parte do preço/ })).toHaveAttribute("aria-pressed", "true");
    await expect(total).toHaveText(/R\$\s*44,17/);
    await expect(nota).toContainText("Este ganho é 40% do preço e 66,7% sobre o custo");

    await page.getByRole("button", { name: /Acréscimo no custo/ }).click();
    await expect(page.getByRole("button", { name: /Acréscimo no custo/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("textbox", { name: "Acréscimo sobre o custo" })).toHaveValue("40");
    await expect(total).toHaveText(/R\$\s*37,10/);
    await expect(nota).toContainText("Este ganho é 28,6% do preço e 40% sobre o custo");

    await page.getByRole("textbox", { name: "Materiais" }).fill("100,00");
    await expect(total).toHaveText(/R\$\s*160,30/); // 114,50 x 1,4
    await page.getByRole("button", { name: /Parte do preço/ }).click();
    await expect(total).toHaveText(/R\$\s*190,83/); // 114,50 / 0,6
  });

  test("margem de 100% ou mais e custo inválido mostram erro", async ({ page }) => {
    await abrir(page, "atelie/preco");
    const pct = page.getByRole("textbox", { name: "Margem sobre a venda" });
    await pct.fill("100");
    await expect(page.getByRole("alert")).toHaveText("A margem sobre a venda precisa ser menor que 100%.");
    await page.getByRole("button", { name: /Acréscimo no custo/ }).click();
    await expect(page.locator(".preco-total strong")).toHaveText(/R\$\s*53,00/); // 26,50 x 2
    await page.getByRole("textbox", { name: "Seu trabalho" }).fill("abc");
    await expect(page.getByRole("alert")).toHaveText("Confira os custos informados.");
  });

  test("começar do custo de uma peça preenche os materiais", async ({ page }) => {
    await abrir(page, "atelie/preco");
    await page.getByRole("combobox", { name: /Começar de uma peça/ }).selectOption({ label: "Bella Vida" });
    await expect(page.getByRole("textbox", { name: "Materiais" })).toHaveValue("14,00");
    await expect(page.getByRole("textbox", { name: "Embalagem" })).toHaveValue("0,00");
  });
});

test.describe("ateliê: dinheiro parado", () => {
  test("o filtro de dias (15, 30, 60, 90) muda a lista e o resumo", async ({ page }) => {
    await abrir(page, "atelie/parado");
    const dias = (n: number) => page.getByRole("group", { name: "Paradas há mais de" }).getByRole("button", { name: `${n} dias` });
    const linhas = page.locator("ul.parado > li");
    // idades do seed: 118, 96, 64, 47, 38 (acima de 30) e 21 (acima de 15)
    await expect(dias(30)).toHaveAttribute("aria-pressed", "true");
    await expect(linhas).toHaveCount(5);
    await expect(linhas.first()).toContainText("Vela Surpresa");
    await expect(linhas.first()).toContainText("118 dias");

    await dias(15).click();
    await expect(dias(15)).toHaveAttribute("aria-pressed", "true");
    await expect(linhas).toHaveCount(6);
    await expect(linhas.last()).toContainText("Kit English Pear");
    await dias(60).click();
    await expect(linhas).toHaveCount(3);
    await dias(90).click();
    await expect(linhas).toHaveCount(2);
    await expect(resumoDe(page, "Guardado em peças antigas")).toHaveText(/R\$\s*120,00/); // 22 x 2 + 19 x 4

    // mais caras de fazer primeiro: depende do filtro 30 dias
    await dias(30).click();
    await page.getByRole("button", { name: "As mais caras de fazer" }).click();
    await expect(linhas.first()).toContainText("English Pear");
    await expect(linhas.first()).not.toContainText("Kit");

    // o limite fica guardado e o resumo usa o mesmo número
    await dias(90).click();
    await page.reload();
    await expect(dias(90)).toHaveAttribute("aria-pressed", "true");
    await abrir(page, "atelie/resumo");
    await expect(page.getByRole("button", { name: /6\s*peças paradas há mais de 90 dias/ })).toBeVisible();
  });

  test("vender uma peça parada tira unidades da lista", async ({ page }) => {
    await abrir(page, "atelie/parado");
    const linhas = page.locator("ul.parado > li");
    await linhas.first().getByRole("button", { name: "Vendi: Vela Surpresa" }).click();
    const d = dialogo(page, "Vendi uma peça");
    await d.getByRole("textbox", { name: "Quantas peças?" }).fill("2");
    await d.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(linhas).toHaveCount(4);
    await expect(linhas.filter({ hasText: "Vela Surpresa" })).toHaveCount(0);
  });
});

test.describe("ateliê: histórico", () => {
  test("filtra por tipo de movimentação", async ({ page }) => {
    await abrir(page, "atelie/historico");
    const itens = page.locator("ol.linha-tempo > li");
    const tipo = (n: string) => page.getByRole("group", { name: "Mostrar" }).getByRole("button", { name: n, exact: true });
    await expect(tipo("Tudo")).toHaveAttribute("aria-pressed", "true");
    await expect(itens).toHaveCount(10);

    await tipo("Vendas").click();
    await expect(tipo("Vendas")).toHaveAttribute("aria-pressed", "true");
    await expect(itens).toHaveCount(5);
    await expect(page.locator("ol.linha-tempo > li.k-venda")).toHaveCount(5);

    await tipo("Compras").click();
    await expect(itens).toHaveCount(1);
    await expect(itens.first()).toContainText("Material comprado");
    await tipo("Fabricação").click();
    await expect(itens).toHaveCount(1);
    await tipo("Cadastros").click();
    await expect(itens).toHaveCount(0);
    await expect(page.getByText("Nada registrado deste tipo ainda.")).toBeVisible();
    await tipo("Tudo").click();
    await expect(itens).toHaveCount(10);
  });

  test("o histórico ganha o que o usuário faz, em ordem do mais novo", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await page.getByRole("button", { name: "Vendi: Bella Vida" }).click();
    await dialogo(page, "Vendi uma peça").getByRole("button", { name: "Confirmar venda" }).click();
    await abrir(page, "atelie/historico");
    await expect(page.locator("ol.linha-tempo > li").first()).toContainText("Peças vendidas");
    await expect(page.locator("ol.linha-tempo > li").first()).toContainText("Bella Vida");
    await expect(page.locator(".dias section").first().getByRole("heading")).toHaveText("Hoje");
    await expect(page.locator("ol.linha-tempo > li")).toHaveCount(11);
  });
});
