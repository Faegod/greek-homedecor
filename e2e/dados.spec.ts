import { readFileSync } from "node:fs";
import { CHAVE, abrir, abrirFicha, aviso, bruto, dialogo, estado, expect, livres, peca, test, venderUma } from "./ajuda";

const VELA = "Vela Amor Delicado";

test.describe("ateliê: guardar e restaurar", () => {
  test("baixar a cópia, restaurar a demonstração e trazer a cópia de volta", async ({ page }, info) => {
    await abrir(page, "atelie/pecas");
    await venderUma(page, VELA);
    await expect(livres(peca(page, VELA))).toHaveText("1");
    expect((await estado(page)).sales).toHaveLength(6);

    // baixar
    await abrir(page, "atelie/dados");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Baixar cópia" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^atelie-greek-homedecor-\d{4}-\d{2}-\d{2}\.json$/);
    const arquivo = info.outputPath("copia.json");
    await download.saveAs(arquivo);
    const copia = JSON.parse(readFileSync(arquivo, "utf8"));
    expect(copia).toMatchObject({ app: "greek-homedecor", versao: 2 });
    expect(copia.dados.sales).toHaveLength(6);
    await expect(aviso(page, "Cópia salva nos seus downloads.")).toBeVisible();

    // restaurar a demonstração pede confirmação; cancelar não muda nada
    await page.getByRole("button", { name: "Restaurar demonstração" }).click();
    const pergunta = dialogo(page, "Restaurar demonstração?");
    await expect(pergunta).toContainText("Suas alterações e fotografias serão trocadas");
    await pergunta.getByRole("button", { name: "Cancelar" }).click();
    await expect(pergunta).toBeHidden();
    expect((await estado(page)).sales).toHaveLength(6);

    await page.getByRole("button", { name: "Restaurar demonstração" }).click();
    await dialogo(page, "Restaurar demonstração?").getByRole("button", { name: "Restaurar demonstração" }).click();
    await expect(aviso(page, "Demonstração restaurada.")).toBeVisible();
    expect((await estado(page)).sales).toHaveLength(5);
    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, VELA))).toHaveText("2");

    // trazer a cópia: confirma e o estado volta a ser o da cópia
    await abrir(page, "atelie/dados");
    await page.getByTestId("backup").setInputFiles(arquivo);
    const usar = dialogo(page, "Usar esta cópia?");
    await expect(usar).toContainText("11 peças, 17 materiais e 6 vendas");
    await usar.getByRole("button", { name: "Usar a cópia" }).click();
    await expect(aviso(page, "Cópia restaurada.")).toBeVisible();
    expect((await estado(page)).sales).toHaveLength(6);
    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, VELA))).toHaveText("1");
  });

  test("cancelar a importação não troca o estoque", async ({ page }, info) => {
    await abrir(page, "atelie/dados");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Baixar cópia" }).click(),
    ]);
    const arquivo = info.outputPath("copia.json");
    await download.saveAs(arquivo);
    await abrir(page, "atelie/pecas");
    await venderUma(page, VELA);
    const antes = await bruto(page);
    await abrir(page, "atelie/dados");
    await page.getByTestId("backup").setInputFiles(arquivo);
    await dialogo(page, "Usar esta cópia?").getByRole("button", { name: "Cancelar" }).click();
    expect(await bruto(page)).toBe(antes);
  });

  test("recusa arquivos inválidos e mantém o estado", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await venderUma(page, VELA);
    const antes = await bruto(page);
    await abrir(page, "atelie/dados");
    const envia = (name: string, conteudo: string) =>
      page.getByTestId("backup").setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(conteudo) });
    const erro = page.locator("section").getByRole("alert");

    await envia("lixo.json", "isto não é json");
    await expect(erro).toHaveText("Este arquivo não parece ser um backup do ateliê.");
    await envia("outro.json", JSON.stringify({ app: "outro-app", dados: {} }));
    await expect(erro).toHaveText("Este arquivo não parece ser um backup do ateliê.");
    await envia("quebrado.json", JSON.stringify({ app: "greek-homedecor", versao: 2, dados: { products: "x", materials: [] } }));
    await expect(erro).toContainText("O arquivo não é um backup válido");
    await envia(
      "preco-negativo.json",
      JSON.stringify({
        app: "greek-homedecor",
        versao: 2,
        dados: {
          products: [{ id: "a", name: "A", category: "c", scent: "", notes: "", image: "", cost: -1, price: 1, date: "2026-01-01", lots: [] }],
          materials: [],
          recipes: {},
          history: [],
        },
      }),
    );
    await expect(erro).toContainText("O arquivo não é um backup válido (peças)");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await bruto(page)).toBe(antes);

    // um arquivo válido limpa o erro anterior
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Baixar cópia" }).click(),
    ]);
    const valido = readFileSync((await download.path())!, "utf8");
    await envia("bom.json", valido);
    await expect(dialogo(page, "Usar esta cópia?")).toBeVisible();
    await expect(erro).toHaveCount(0);
  });
});

test.describe("persistência e dados corrompidos", () => {
  test("tudo o que o usuário faz sobrevive a recarregar", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await venderUma(page, VELA);
    await peca(page, "Bella Vida").getByRole("button", { name: "Reservar: Bella Vida" }).click();
    await dialogo(page, "Reservei uma peça").getByRole("button", { name: "Confirmar reserva" }).click();
    await abrir(page, "atelie/parado");
    await page.getByRole("button", { name: "60 dias" }).click();
    await abrir(page, "atelie/compras");
    await page.getByRole("button", { name: "Comprei Fitas" }).click();
    await dialogo(page, "Comprei material").getByRole("button", { name: "Guardar no estoque" }).click();

    await page.reload();
    await expect(page.locator("ul.compras > li")).toHaveCount(2);
    await abrir(page, "atelie/parado");
    await expect(page.getByRole("button", { name: "60 dias" })).toHaveAttribute("aria-pressed", "true");
    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, VELA))).toHaveText("1");
    await expect(livres(peca(page, "Bella Vida"))).toHaveText("3");
    await expect(peca(page, "Bella Vida").locator(".estoque-n small")).toContainText("e 1 reservada");
    const ficha = await abrirFicha(page, "Bella Vida");
    await expect(ficha).toContainText("Reserva realizada");
  });

  for (const [nome, conteudo] of [
    ["JSON quebrado", "{quebrado"],
    ["null", "null"],
    ["lista", "[]"],
    ["texto", '"texto"'],
    ["sem receitas", '{"products":[],"materials":[],"history":[]}'],
    ["peça com tipo errado", '{"products":[{"id":1}],"materials":[],"recipes":{},"history":[]}'],
  ] as const) {
    test(`dados corrompidos (${nome}) não derrubam o painel e voltam aos exemplos`, async ({ page, erros }) => {
      await page.goto("/#atelie/resumo");
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CHAVE, conteudo]);
      await page.reload();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("Os dados salvos neste navegador não puderam ser lidos.")).toBeVisible();
      for (const rota of ["pecas", "materiais", "compras", "receitas", "vendas", "parado", "preco", "historico", "dados"]) {
        await abrir(page, "atelie/" + rota);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
      await abrir(page, "atelie/pecas");
      await expect(page.locator("ul.estoque > li")).toHaveCount(11);
      expect(erros, "erros de console").toEqual([]);
    });
  }

  test("depois de corrompido, o primeiro registro grava dados válidos", async ({ page }) => {
    await page.goto("/#atelie/pecas");
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CHAVE, "{quebrado"]);
    await page.reload();
    await venderUma(page, VELA);
    const salvo = await estado(page);
    expect(salvo.sales).toHaveLength(6);
    await page.reload();
    await expect(page.getByText("Os dados salvos neste navegador não puderam ser lidos.")).toHaveCount(0);
    await expect(livres(peca(page, VELA))).toHaveText("1");
  });

  test("favoritos e presente corrompidos não derrubam a vitrine", async ({ page, erros }) => {
    await page.goto("/#catalogo");
    await page.evaluate(() => {
      localStorage.setItem("greek-homedecor.favoritos", "{{{");
      localStorage.setItem("greek-homedecor.presente", '{"items":5}');
    });
    await page.reload();
    await expect(page.locator("[data-cartao]")).toHaveCount(11);
    await abrir(page, "presente");
    await expect(page.getByText("A caixa está vazia.")).toBeVisible();
    await page.evaluate(() => localStorage.setItem("greek-homedecor.favoritos", "[1,2]"));
    await page.reload();
    await abrir(page, "catalogo/favoritos");
    await expect(page.locator("[data-cartao]")).toHaveCount(0);
    expect(erros, "erros de console").toEqual([]);
  });

  test("uma peça do presente que saiu do catálogo é ignorada", async ({ page, erros }) => {
    await page.goto("/#presente");
    await page.evaluate(() =>
      localStorage.setItem("greek-homedecor.presente", JSON.stringify({ items: ["mystic", "fantasma"], occasion: "Natal", message: "oi" })),
    );
    await page.reload();
    await expect(page.locator(".prateleira-topo span")).toHaveText("1 de 5");
    expect(erros, "erros de console").toEqual([]);
  });
});
