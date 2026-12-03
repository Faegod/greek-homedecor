import { expect, test } from "./ajuda";

const rotas = [
  "inicio",
  "colecoes",
  "colecoes/3",
  "catalogo",
  "catalogo/2",
  "catalogo/favoritos",
  "produto/mystic",
  "produto/natal",
  "produto/naoexiste",
  "presente",
  "sobre",
  "contato",
  "galeria",
  "atelie",
  ...["resumo", "pecas", "materiais", "compras", "receitas", "vendas", "parado", "preco", "historico", "dados"].map(
    (s) => "atelie/" + s,
  ),
];

// O projeto "computador" percorre larguras de computador, tablet e celular
// pequeno; o projeto "celular" confere o aparelho emulado (390 px) e 360 px.
test.describe("todas as rotas: sem rolagem lateral e sem erros no console", () => {
  for (const largura of [1440, 1024, 768, 390, 360]) {
    test(`largura ${largura}px`, async ({ page, erros, viewport }, info) => {
      const padrao = viewport!.width;
      const celular = info.project.name === "celular";
      test.skip(
        celular ? ![390, 360].includes(largura) : largura === 390,
        "largura coberta pelo outro projeto",
      );
      if (largura !== padrao) await page.setViewportSize({ width: largura, height: 900 });
      for (const rota of rotas) {
        await page.goto("/#" + rota);
        await expect(page.locator("main")).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(
          () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))),
        );
        const medidas = await page.evaluate(() => ({
          rolagem: document.documentElement.scrollWidth,
          largura: document.documentElement.clientWidth,
        }));
        expect
          .soft(medidas.rolagem, `#${rota} a ${largura}px: scrollWidth ${medidas.rolagem} > clientWidth ${medidas.largura}`)
          .toBeLessThanOrEqual(medidas.largura);
      }
      expect(erros, "erros de console").toEqual([]);
    });
  }
});
