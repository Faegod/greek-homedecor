import { abrir, dialogo, expect, test } from "./ajuda";

const INSTAGRAM = "https://www.instagram.com/greek_homedecor/";
const MYSTIC = "Mystic — Chá Branco com Cristais";

test.describe("vitrine: navegação", () => {
  test("menu do computador leva a cada página", async ({ page, isMobile }) => {
    test.skip(isMobile, "o menu superior só aparece em telas largas");
    await abrir(page, "inicio");
    const menu = page.getByRole("navigation", { name: "Principal" });
    await expect(page.getByRole("button", { name: "Abrir menu" })).toBeHidden();
    for (const [nome, hash, titulo] of [
      ["Coleções", "colecoes", /Coleções/],
      ["Catálogo", "catalogo", /Catálogo/],
      ["O ateliê", "sobre", /./],
      ["Contato", "contato", /Vamos/],
    ] as const) {
      await menu.getByRole("link", { name: nome }).click();
      await expect(page).toHaveURL(new RegExp("#" + hash + "$"));
      await expect(menu.getByRole("link", { name: nome })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(titulo);
    }
    await expect(page).toHaveTitle(/Contato · Greek HomeDecor/);
    await page.getByRole("link", { name: /Meu Ateliê/ }).first().click();
    await expect(page).toHaveURL(/#atelie$/);
    await expect(page.getByRole("navigation", { name: "Meu Ateliê" })).toBeVisible();
  });

  test("menu do celular abre, fecha com Escape e navega", async ({ page, isMobile }) => {
    test.skip(!isMobile, "o menu em gaveta só existe em telas estreitas");
    await abrir(page, "inicio");
    const abrirMenu = page.getByRole("button", { name: "Abrir menu" });
    const gaveta = page.locator("#menu");
    await expect(gaveta).toHaveAttribute("inert", "");
    await abrirMenu.click();
    await expect(page.getByRole("button", { name: "Fechar menu" })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: "Menu" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gaveta).toHaveAttribute("inert", "");
    await expect(abrirMenu).toHaveAttribute("aria-expanded", "false");

    await abrirMenu.click();
    await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Catálogo" }).click();
    await expect(page).toHaveURL(/#catalogo$/);
    await expect(gaveta).toHaveAttribute("inert", "");

    await abrirMenu.click();
    await page.getByRole("link", { name: "Monte um presente" }).click();
    await expect(page).toHaveURL(/#presente$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("seu presente");
  });

  test("rota desconhecida cai no início e peça inexistente avisa", async ({ page }) => {
    await abrir(page, "naoexiste");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.locator(".hero")).toBeVisible();
    await abrir(page, "produto/naoexiste");
    await expect(page.getByRole("heading", { name: "Esta peça não está no catálogo." })).toBeVisible();
    await page.getByRole("link", { name: "Ver o catálogo" }).click();
    await expect(page).toHaveURL(/#catalogo$/);
  });

  test("coleções: o atalho de uma coleção leva até ela", async ({ page }) => {
    await abrir(page, "colecoes");
    await page.getByRole("navigation", { name: "Ir para uma coleção" }).getByRole("link", { name: "Wax melts" }).click();
    await expect(page).toHaveURL(/#colecoes\/3$/);
    await expect(page.locator("#colecao-3")).toBeInViewport();
    await page.locator("#colecao-3").getByRole("link", { name: "Ver peças" }).click();
    await expect(page).toHaveURL(/#catalogo\/3$/);
    await expect(page.locator("[data-cartao]")).toHaveCount(1);
  });
});

test.describe("vitrine: abertura", () => {
  test.describe("com movimento normal", () => {
    test.use({ pularAbertura: false, contextOptions: { reducedMotion: "no-preference" } });
    const espiar = (page: import("@playwright/test").Page) =>
      page.addInitScript(() =>
        document.addEventListener("DOMContentLoaded", () => {
          (window as unknown as { __abrindo: boolean }).__abrindo =
            document.documentElement.hasAttribute("data-abrindo");
        }),
      );
    const abrindo = (page: import("@playwright/test").Page) =>
      page.evaluate(() => (window as unknown as { __abrindo: boolean }).__abrindo);

    test("toca na primeira visita à home, termina sozinha e não repete ao recarregar", async ({ page }) => {
      await espiar(page);
      await page.goto("/", { waitUntil: "commit" });
      await expect(page.locator("html")).toHaveAttribute("data-abrindo", "");
      await expect(page.locator("html")).not.toHaveAttribute("data-abrindo", "", { timeout: 6000 });
      expect(await abrindo(page)).toBe(true);
      expect(await page.evaluate(() => sessionStorage.getItem("ghd-abertura"))).toBe("1");
      await page.reload();
      expect(await abrindo(page)).toBe(false);
      await expect(page.locator("html")).not.toHaveAttribute("data-abrindo", "");
    });

    test("um toque na tela encerra a abertura", async ({ page }) => {
      // sem o temporizador de 2,3 s, só o toque pode encerrar a abertura
      await page.addInitScript(() => {
        const original = window.setTimeout.bind(window);
        window.setTimeout = ((f: TimerHandler, ms?: number, ...a: unknown[]) =>
          ms === 2300 ? 0 : original(f, ms, ...a)) as typeof window.setTimeout;
      });
      await page.goto("/#inicio");
      await page.waitForSelector(".vitrine", { state: "attached" });
      await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
      await expect(page.locator("html")).toHaveAttribute("data-abrindo", "");
      await page.mouse.click(5, 5);
      await expect(page.locator("html")).not.toHaveAttribute("data-abrindo", "");
    });

    test("não toca quando a primeira página é outra", async ({ page }) => {
      await espiar(page);
      await page.goto("/#catalogo");
      expect(await abrindo(page)).toBe(false);
    });
  });

  test("com movimento reduzido nunca toca", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.removeItem("ghd-abertura"));
    await page.goto("/#inicio");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-abrindo", "");
  });
});

test.describe("vitrine: catálogo", () => {
  const cartoes = (page: import("@playwright/test").Page) => page.locator("[data-cartao]");
  const contagem = (page: import("@playwright/test").Page) => page.locator(".catalogo .so-leitor");

  test("busca por nome, sem acento e com resultado vazio", async ({ page }) => {
    await abrir(page, "catalogo");
    await expect(cartoes(page)).toHaveCount(11);
    await expect(contagem(page)).toHaveText("11 peças");
    const busca = page.getByRole("searchbox", { name: "Buscar pelo nome" });

    await busca.fill("mystic");
    await expect(cartoes(page)).toHaveCount(1);
    await expect(contagem(page)).toHaveText("1 peça");

    await busca.fill("cha branco");
    await expect(cartoes(page)).toHaveCount(1);
    await expect(cartoes(page).first()).toContainText("Mystic");

    await busca.fill("pear");
    await expect(cartoes(page)).toHaveCount(3);

    await busca.fill("zzzz");
    await expect(cartoes(page)).toHaveCount(0);
    await expect(contagem(page)).toHaveText("0 peças");
    await expect(page.getByText("Nenhuma peça com esse nome por aqui.")).toBeVisible();
    await page.getByRole("button", { name: "Ver todas as peças" }).click();
    await expect(cartoes(page)).toHaveCount(11);
    await expect(busca).toHaveValue("");

    await busca.fill("vela");
    await page.getByRole("button", { name: "Limpar busca" }).click();
    await expect(busca).toHaveValue("");
    await expect(cartoes(page)).toHaveCount(11);
  });

  test("filtro por categoria e combinação com a busca", async ({ page }) => {
    await abrir(page, "catalogo");
    const categoria = (nome: string) => page.getByRole("button", { name: nome, exact: true });
    await categoria("Velas aromáticas").click();
    await expect(page).toHaveURL(/#catalogo\/0$/);
    await expect(categoria("Velas aromáticas")).toHaveAttribute("aria-pressed", "true");
    await expect(categoria("Tudo")).toHaveAttribute("aria-pressed", "false");
    await expect(cartoes(page)).toHaveCount(3);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Velas aromáticas");

    await page.getByRole("searchbox", { name: "Buscar pelo nome" }).fill("surpresa");
    await expect(cartoes(page)).toHaveCount(1);
    await page.getByRole("searchbox", { name: "Buscar pelo nome" }).fill("pear");
    await expect(cartoes(page)).toHaveCount(0);

    await categoria("Perfumes e body splash").click();
    await expect(cartoes(page)).toHaveCount(1);
    await categoria("Tudo").click();
    await expect(page).toHaveURL(/#catalogo$/);
    await expect(cartoes(page)).toHaveCount(3);
  });
});

test.describe("vitrine: peça", () => {
  test("detalhe, anterior, próxima e relacionadas", async ({ page }) => {
    await abrir(page, "produto/mystic");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(MYSTIC);
    await expect(page).toHaveTitle(new RegExp(MYSTIC));
    await expect(page.getByText("Aroma no rótulo")).toBeVisible();
    const vizinhos = page.getByRole("navigation", { name: "Outras peças" });
    await expect(vizinhos.getByRole("link", { name: /Anterior/ })).toContainText("Coleção de Natal");
    await expect(vizinhos.getByRole("link", { name: /Próxima/ })).toContainText("English Pear");

    const relacionadas = page.locator(".relacionadas [data-cartao]");
    await expect(relacionadas).toHaveCount(3);
    await expect(page.locator(".relacionadas [data-cartao='mystic']")).toHaveCount(0);

    await vizinhos.getByRole("link", { name: /Próxima/ }).click();
    await expect(page).toHaveURL(/#produto\/english-pear$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("English Pear");
    await vizinhos.getByRole("link", { name: /Anterior/ }).click();
    await expect(page).toHaveURL(/#produto\/mystic$/);

    await page.locator(".relacionadas [data-cartao] a").first().click();
    await expect(page).not.toHaveURL(/#produto\/mystic$/);
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText(MYSTIC);
  });

  test("a lista é circular: anterior da primeira é a última", async ({ page }) => {
    await abrir(page, "produto/amor-delicado");
    await expect(page.getByRole("link", { name: /Anterior/ })).toHaveAttribute("href", "#produto/vela-surpresa");
    await abrir(page, "produto/vela-surpresa");
    await expect(page.getByRole("link", { name: /Próxima/ })).toHaveAttribute("href", "#produto/amor-delicado");
  });

  test("ampliar a fotografia abre uma janela e Escape fecha", async ({ page, isMobile }) => {
    await abrir(page, "produto/mystic");
    await page.getByRole("group", { name: "Fotografias" }).getByRole("button", { name: "Fotografia 2" }).click();
    await expect(page.getByRole("button", { name: "Fotografia 2" })).toHaveAttribute("aria-pressed", "true");
    const abrirZoom = page.getByRole("button", { name: "Ampliar fotografia de " + MYSTIC });
    await abrirZoom.click();
    const zoom = dialogo(page, MYSTIC);
    await expect(zoom).toBeVisible();
    await expect(zoom.getByRole("img", { name: MYSTIC })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(zoom).toBeHidden();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await abrirZoom.click();
    await expect(zoom).toBeVisible();
    await zoom.getByRole("button", { name: "Fechar" }).click();
    await expect(zoom).toBeHidden();
    if (!isMobile) await expect(abrirZoom).toBeFocused();
  });

  test("favoritar persiste ao recarregar e aparece nos favoritos", async ({ page }) => {
    await abrir(page, "produto/mystic");
    const guardar = page.getByRole("button", { name: "Guardar nos favoritos: " + MYSTIC });
    await guardar.click();
    const tirar = page.getByRole("button", { name: "Tirar dos favoritos: " + MYSTIC });
    await expect(tirar).toBeVisible();
    await expect(page.getByRole("link", { name: "Favoritos: 1" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "Tirar dos favoritos: " + MYSTIC })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("greek-homedecor.favoritos"))).toContain("mystic");

    await page.getByRole("link", { name: "Favoritos: 1" }).click();
    await expect(page).toHaveURL(/#catalogo\/favoritos$/);
    await expect(page.locator("[data-cartao]")).toHaveCount(1);
    await expect(page.getByRole("button", { name: /^Favoritos \(1\)/ })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Tirar dos favoritos: " + MYSTIC }).click();
    await expect(page.locator("[data-cartao]")).toHaveCount(0);
    await expect(page.getByText("Toque no coração de uma peça para guardá-la aqui.")).toBeVisible();
  });

  test("consultar disponibilidade abre o contato com a mensagem da peça", async ({ page }) => {
    await abrir(page, "produto/mystic");
    await page.getByRole("button", { name: "Consultar disponibilidade" }).click();
    const d = dialogo(page, "Converse com o ateliê");
    await expect(d).toContainText("Gostaria de consultar a disponibilidade de " + MYSTIC);
    await expect(d.getByRole("link", { name: /Instagram/ })).toHaveAttribute("href", INSTAGRAM);
    await page.keyboard.press("Escape");
    await expect(d).toBeHidden();
  });
});

test.describe("vitrine: monte um presente", () => {
  const prateleira = (page: import("@playwright/test").Page, nome: string) =>
    page.locator(".prateleira-pecas").getByRole("button", { name: nome, exact: true });
  const contador = (page: import("@playwright/test").Page) => page.locator(".prateleira-topo span");
  const nomes = ["Vela Amor Delicado", "Bella Vida", "Wax melts", "Coleção de Natal", MYSTIC];

  test("adicionar, limite de 5, remover, ocasião, recado e resumo", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await abrir(page, "presente");
    await expect(page.getByText("A caixa está vazia.")).toBeVisible();
    await expect(page.getByText("As peças escolhidas aparecem aqui.")).toBeVisible();

    for (const [i, n] of nomes.entries()) {
      await prateleira(page, n).click();
      await expect(contador(page)).toHaveText(`${i + 1} de 5`);
    }
    const caixa = page.getByRole("list", { name: "Peças escolhidas" });
    await expect(caixa.getByRole("listitem")).toHaveCount(5);
    await expect(page.locator(".presente-resumo ol li")).toHaveText(nomes);

    // limite: a prateleira trava e a nota explica
    await expect(page.getByText("A caixa está completa. Tire uma peça para trocar.")).toBeVisible();
    await expect(prateleira(page, "English Pear")).toBeDisabled();
    await expect(prateleira(page, "Bella Vida")).toBeEnabled();

    // remover pela caixa
    await caixa.getByRole("button", { name: "Tirar Bella Vida" }).click();
    await expect(contador(page)).toHaveText("4 de 5");
    await expect(caixa.getByRole("listitem")).toHaveCount(4);
    await expect(prateleira(page, "Bella Vida")).toHaveAttribute("aria-pressed", "false");
    await expect(prateleira(page, "English Pear")).toBeEnabled();
    // remover pela prateleira (a peça marcada desmarca)
    await prateleira(page, "Wax melts").click();
    await expect(contador(page)).toHaveText("3 de 5");

    // ocasião
    const natal = page.getByRole("group", { name: "Ocasião" }).getByRole("button", { name: "Natal" });
    await expect(page.getByText("Escolha uma ocasião, se quiser.")).toBeVisible();
    await natal.click();
    await expect(natal).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Para: Natal")).toBeVisible();
    await natal.click();
    await expect(page.getByText("Escolha uma ocasião, se quiser.")).toBeVisible();
    await natal.click();

    // recado
    await page.getByRole("textbox", { name: "3. O recado" }).fill("Feliz Natal!");
    await expect(page.getByText("128 letras restantes")).toBeVisible();
    await expect(page.locator(".presente-resumo blockquote")).toHaveText("Feliz Natal!");
    await expect(page.locator(".caixa-cartao")).toContainText("Feliz Natal!");

    // o presente sobrevive ao recarregar
    await page.reload();
    await expect(contador(page)).toHaveText("3 de 5");
    await expect(page.getByText("Para: Natal")).toBeVisible();

    // resumo pronto para conversar
    await page.getByRole("button", { name: "Conversar com o ateliê" }).click();
    const d = dialogo(page, "Converse com o ateliê");
    const resumo = d.locator(".contato-recado");
    await expect(resumo).toContainText("Gostaria de conversar sobre um presente:");
    for (const n of ["Vela Amor Delicado", "Coleção de Natal", MYSTIC]) await expect(resumo).toContainText("• " + n);
    await expect(resumo).not.toContainText("Bella Vida");
    await expect(resumo).toContainText("Ocasião: Natal");
    await expect(resumo).toContainText("Recado: “Feliz Natal!”");
    await page.keyboard.press("Escape");

    // copiar o resumo
    await page.getByRole("button", { name: "Copiar resumo" }).click();
    await expect(page.getByText("Resumo copiado.")).toBeVisible();
    const copiado = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiado).toContain("• Vela Amor Delicado");
    expect(copiado).toContain("Ocasião: Natal");

    // recomeçar
    await page.getByRole("button", { name: "Começar de novo" }).click();
    await expect(contador(page)).toHaveText("0 de 5");
    await expect(page.getByText("A caixa está vazia.")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "3. O recado" })).toHaveValue("");
  });

  test("colocar em um presente a partir da peça respeita o limite", async ({ page }) => {
    await abrir(page, "produto/mystic");
    await page.getByRole("button", { name: "Colocar em um presente" }).click();
    await expect(page).toHaveURL(/#presente$/);
    await expect(contador(page)).toHaveText("1 de 5");
    await expect(prateleira(page, MYSTIC)).toHaveAttribute("aria-pressed", "true");
    await abrir(page, "produto/mystic");
    await expect(page.getByRole("button", { name: "Ver no presente" })).toBeVisible();
  });
});

test.describe("vitrine: contato", () => {
  test("sem número de WhatsApp o diálogo mostra o Instagram e o aviso", async ({ page }) => {
    // o contato.json do projeto está vazio: o aviso é o caminho esperado
    const [resposta] = await Promise.all([
      page.waitForResponse(/contato\.json$/),
      page.goto("/#contato"),
    ]);
    expect((await resposta.json()).whatsapp).toBe("");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("conversar");
    await expect(page.locator("main .contato-nota")).toContainText("O número de WhatsApp do ateliê será incluído em breve");
    await expect(page.getByRole("link", { name: "Abrir o Instagram" })).toHaveAttribute("href", INSTAGRAM);

    await page.getByRole("button", { name: "WhatsApp" }).click();
    const d = dialogo(page, "Converse com o ateliê");
    await expect(d).toBeVisible();
    await expect(d.getByRole("link", { name: "Abrir o Instagram" })).toHaveAttribute("href", INSTAGRAM);
    await expect(d.getByRole("link", { name: "Abrir o Instagram" })).toHaveAttribute("target", "_blank");
    await expect(d.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
    await expect(d.locator(".contato-nota")).toHaveText(
      "O número de WhatsApp do ateliê será incluído em breve. Nada é enviado automaticamente.",
    );
    await d.getByRole("button", { name: "Fechar" }).click();
    await expect(d).toBeHidden();
  });

  test("com número configurado o diálogo ganha o link do WhatsApp", async ({ page }) => {
    await page.route(/contato\.json$/, (r) => r.fulfill({ json: { whatsapp: "5561999990000" } }));
    await Promise.all([page.waitForResponse(/contato\.json$/), page.goto("/#contato")]);
    await expect(page.locator("main .contato-nota")).toHaveCount(0);
    await page.getByRole("button", { name: "WhatsApp" }).click();
    const d = dialogo(page, "Converse com o ateliê");
    const wa = d.getByRole("link", { name: "Conversar pelo WhatsApp" });
    await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/5561999990000\?text=/);
    await expect(d.locator(".contato-nota")).toHaveText("A mensagem só é enviada por você, no aplicativo.");
  });
});
