import { abrir, aviso, dialogo, estado, expect, livres, material, peca, test } from "./ajuda";

const filtro = (page: import("@playwright/test").Page, nome: string | RegExp) =>
  page.getByRole("group", { name: "Mostrar" }).getByRole("button", { name: nome });

test.describe("ateliê: materiais", () => {
  test("comprar atualiza a quantidade e o filtro de nível", async ({ page }) => {
    await abrir(page, "atelie/materiais");
    await expect(filtro(page, /^Todos/)).toContainText("17");
    await expect(filtro(page, /^Precisa comprar/)).toContainText("3");
    await filtro(page, /^Precisa comprar/).click();
    await expect(page.locator("ul.materiais > li")).toHaveCount(3);
    await expect(material(page, "Frascos")).toContainText("4 un");

    await material(page, "Frascos").getByRole("button").click();
    const ficha = dialogo(page, "Frascos");
    await ficha.getByRole("button", { name: "Comprei", exact: true }).click();
    const d = dialogo(page, "Comprei material");
    await d.getByRole("textbox", { name: "Quanto você comprou?" }).fill("10");
    await expect(d.getByRole("textbox", { name: "Valor total pago" })).toHaveValue("45,00");
    await d.getByRole("button", { name: "Guardar no estoque" }).click();
    await expect(aviso(page, "Frascos: compra guardada no estoque.")).toBeVisible();

    await expect(filtro(page, /^Precisa comprar/)).toContainText("2");
    await expect(page.locator("ul.materiais > li")).toHaveCount(2);
    await expect(material(page, "Frascos")).toHaveCount(0);
    await filtro(page, /^Todos/).click();
    await expect(material(page, "Frascos")).toContainText("14 un");
    await expect(material(page, "Frascos")).toContainText("Estoque suficiente");

    const salvo = await estado(page);
    expect(salvo.history[0]).toMatchObject({ kind: "compra", amount: "+10 un", note: expect.stringMatching(/^Valor pago: R\$\s45,00$/) });
  });

  test("usar material baixa a quantidade e muda o nível", async ({ page }) => {
    await abrir(page, "atelie/materiais");
    await material(page, "Embalagens").getByRole("button").click();
    await dialogo(page, "Embalagens").getByRole("button", { name: "Usei", exact: true }).click();
    const d = dialogo(page, "Usei material");

    // mais do que existe: erro e nada muda
    await d.getByRole("textbox", { name: "Quanto você usou?" }).fill("99");
    await d.getByRole("button", { name: "Registrar uso" }).click();
    await expect(d.getByRole("alert")).toHaveText("Você só tem 18 un de Embalagens.");
    expect(await estado(page)).toBeNull();

    await d.getByRole("textbox", { name: "Quanto você usou?" }).fill("8");
    await d.getByRole("button", { name: "Registrar uso" }).click();
    await expect(aviso(page, "Embalagens: quantidade atualizada.")).toBeVisible();
    await expect(material(page, "Embalagens")).toContainText("10 un");
    await expect(material(page, "Embalagens")).toContainText("Precisa comprar");
    await expect(filtro(page, /^Precisa comprar/)).toContainText("4");
    await filtro(page, /^Precisa comprar/).click();
    await expect(material(page, "Embalagens")).toBeVisible();
    await expect(page.locator("ul.materiais > li")).toHaveCount(4);
  });

  test("corrigir a quantidade e cadastrar um material novo", async ({ page }) => {
    await abrir(page, "atelie/materiais");
    await page.getByRole("button", { name: "Novo material" }).click();
    const d = dialogo(page, "Novo material");
    await d.getByRole("textbox", { name: "Nome do material" }).fill("Cera de soja");
    await d.getByRole("group", { name: "Medida" }).getByRole("button", { name: "quilos" }).click();
    await d.getByRole("button", { name: "Continuar" }).click();
    await d.getByRole("textbox", { name: "Quanto você tem?" }).fill("0,5");
    await d.getByRole("textbox", { name: "Avisar quando chegar em" }).fill("1");
    await d.getByRole("button", { name: "Cadastrar material" }).click();
    await expect(aviso(page, "Cera de soja entrou no estoque.")).toBeVisible();
    await expect(material(page, "Cera de soja")).toContainText("0,5 kg");
    await expect(material(page, "Cera de soja")).toContainText("Precisa comprar");

    await material(page, "Cera de soja").getByRole("button").click();
    await dialogo(page, "Cera de soja").getByRole("button", { name: "Corrigir quantidade" }).click();
    const ajuste = dialogo(page, "Corrigir quantidade");
    await ajuste.getByRole("textbox", { name: "Quanto você tem de verdade?" }).fill("3");
    await ajuste.getByRole("button", { name: "Guardar correção" }).click();
    await expect(material(page, "Cera de soja")).toContainText("3 kg");
    await expect(material(page, "Cera de soja")).toContainText("Estoque suficiente");
  });
});

test.describe("ateliê: lista de compras", () => {
  test("marcar como comprado com quantidade e valor tira da lista e entra no estoque", async ({ page }) => {
    await abrir(page, "atelie/compras");
    const lista = page.locator("ul.compras > li");
    await expect(lista).toHaveCount(3);
    await expect(lista.filter({ hasText: "Frascos" })).toContainText("8 un");
    await expect(page.locator(".soma")).toContainText(/R\$\s*102,00/);

    await page.getByRole("button", { name: "Comprei Frascos" }).click();
    const d = dialogo(page, "Comprei material");
    await expect(d.getByRole("textbox", { name: "Quanto você comprou?" })).toHaveValue("8");
    await d.getByRole("textbox", { name: "Quanto você comprou?" }).fill("10");
    await d.getByRole("textbox", { name: "Valor total pago" }).fill("50,00");
    await d.getByRole("button", { name: "Guardar no estoque" }).click();

    await expect(lista).toHaveCount(2);
    await expect(lista.filter({ hasText: "Frascos" })).toHaveCount(0);
    await expect(page.locator(".soma")).toContainText(/R\$\s*66,00/);

    await abrir(page, "atelie/materiais");
    await expect(material(page, "Frascos")).toContainText("14 un");
    const salvo = await estado(page);
    expect(salvo.history[0]).toMatchObject({ kind: "compra", note: expect.stringMatching(/^Valor pago: R\$\s50,00$/) });
    // o custo médio considera o valor pago: (4 x 4,50 + 50) / 14
    const frascos = salvo.materials.find((m: { name: string }) => m.name === "Frascos");
    expect(frascos.cost).toBeCloseTo((4 * 4.5 + 50) / 14, 6);
  });

  test("incluir um material à mão, copiar e tirar da lista", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await abrir(page, "atelie/compras");
    await page.getByRole("button", { name: "Pôr outro material" }).click();
    const d = dialogo(page, "Pôr na lista de compras");
    await d.getByRole("button", { name: /^Pavios/ }).click();
    await d.getByRole("textbox", { name: "Quanto quer comprar?" }).fill("20");
    await d.getByRole("button", { name: "Pôr na lista" }).click();
    const item = page.locator("ul.compras > li").filter({ hasText: "Pavios" });
    await expect(item).toContainText("incluído por você");
    await expect(item).toContainText("20 un");

    await page.getByRole("button", { name: "Copiar lista" }).click();
    await expect(aviso(page, "Lista copiada. É só colar onde quiser.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Pavios: 20 un");

    await page.getByRole("button", { name: "Tirar Pavios da lista" }).click();
    await expect(item).toHaveCount(0);
  });
});

test.describe("ateliê: fabricar", () => {
  test("fabricar consome materiais e aumenta as peças", async ({ page }) => {
    await abrir(page, "atelie/receitas");
    await expect(page.locator("ul.receitas > li").filter({ hasText: "Vela Amor Delicado" })).toContainText("dá para fazer 18");
    await page.getByRole("button", { name: "Fabricar Vela Amor Delicado" }).click();
    const d = dialogo(page, "Fabriquei novas peças");
    await expect(d.getByRole("heading", { name: "Materiais conferidos" })).toBeVisible();
    await d.getByRole("textbox", { name: "Quantas peças?" }).fill("3");
    await expect(d.locator(".conferidos li").filter({ hasText: "Cera vegetal" })).toContainText("600 g");
    await d.getByRole("button", { name: "Confirmar fabricação" }).click();
    await expect(aviso(page, `3 peças novas: Vela Amor Delicado.`)).toBeVisible();

    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, "Vela Amor Delicado"))).toHaveText("5");

    await abrir(page, "atelie/materiais");
    await expect(material(page, "Cera vegetal")).toContainText("4,4 kg");
    await expect(material(page, "Pavios")).toContainText("33 un");
    await expect(material(page, "Embalagens")).toContainText("15 un");

    const salvo = await estado(page);
    expect(salvo.history[0]).toMatchObject({ kind: "fabricacao", amount: "+3 un" });
    expect(salvo.history.filter((h: { kind: string }) => h.kind === "consumo").length).toBeGreaterThanOrEqual(7);
  });

  test("fica bloqueado quando faltam materiais e oferece pôr na lista de compras", async ({ page }) => {
    await abrir(page, "atelie/receitas");
    await page.getByRole("button", { name: "Fabricar Vela Amor Delicado" }).click();
    const d = dialogo(page, "Fabriquei novas peças");
    await d.getByRole("textbox", { name: "Quantas peças?" }).fill("19"); // só há 18 embalagens
    await expect(d.getByRole("alert")).toContainText("Faltam materiais para esta quantidade.");
    await expect(d.getByRole("alert")).toContainText("Agora você consegue fazer 18.");
    await expect(d.locator(".conferidos li.falta")).toContainText("Embalagens");
    await expect(d.getByRole("button", { name: "Confirmar fabricação" })).toBeDisabled();

    await d.getByRole("button", { name: "Pôr o que falta na lista de compras" }).click();
    await expect(d.getByRole("button", { name: "Já está na lista de compras" })).toBeDisabled();
    await d.getByRole("button", { name: "Fechar" }).click();

    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, "Vela Amor Delicado"))).toHaveText("2");
    await abrir(page, "atelie/compras");
    await expect(page.locator("ul.compras > li").filter({ hasText: "Embalagens" })).toContainText("incluído por você");

    // com 18 volta a liberar
    await abrir(page, "atelie/receitas");
    await page.getByRole("button", { name: "Fabricar Vela Amor Delicado" }).click();
    const de = dialogo(page, "Fabriquei novas peças");
    await de.getByRole("textbox", { name: "Quantas peças?" }).fill("18");
    await expect(de.getByRole("button", { name: "Confirmar fabricação" })).toBeEnabled();
  });

  test("quantidade inválida não deixa fabricar", async ({ page }) => {
    await abrir(page, "atelie/receitas");
    await page.getByRole("button", { name: "Fabricar Wax melts" }).click();
    const d = dialogo(page, "Fabriquei novas peças");
    await d.getByRole("textbox", { name: "Quantas peças?" }).fill("1,5");
    await expect(d.getByText("Informe um número inteiro de peças.")).toBeVisible();
    await expect(d.getByRole("button", { name: "Confirmar fabricação" })).toBeDisabled();
  });
});
