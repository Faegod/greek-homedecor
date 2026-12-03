import {
  abrir,
  abrirFicha,
  aviso,
  bruto,
  dialogo,
  estado,
  expect,
  livres,
  peca,
  test,
  venderUma,
} from "./ajuda";

// Estoque inicial (seed): Vela Amor Delicado tem 2 livres e 1 reservada.
const VELA = "Vela Amor Delicado";

test.describe("ateliê: vender", () => {
  test("vende pelo atalho do resumo em 3 ações e o estoque baixa", async ({ page }) => {
    await abrir(page, "atelie/resumo");
    // ação 1: atalho; ação 2: escolher a peça; ação 3: confirmar
    await page.getByRole("main").getByRole("button", { name: "Vendi uma peça" }).click();
    const d = dialogo(page, "Vendi uma peça");
    await d.getByRole("button", { name: new RegExp(VELA) }).click();
    await expect(d.getByRole("textbox", { name: "Valor recebido pela venda" })).toHaveValue("35,00");
    await d.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(d).toBeHidden();
    await expect(aviso(page, `Venda registrada: ${VELA}.`)).toBeVisible();

    const salvo = await estado(page);
    expect(salvo.sales).toHaveLength(6);
    expect(salvo.sales[0]).toMatchObject({ name: VELA, qty: 1, total: 35 });
    await abrir(page, "atelie/pecas");
    await expect(livres(peca(page, VELA))).toHaveText("1");
  });

  test("desfazer a venda restaura o estoque e o que estava guardado", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await venderUma(page, VELA);
    await expect(livres(peca(page, VELA))).toHaveText("1");
    expect(await estado(page)).not.toBeNull();

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(aviso(page, "Pronto, voltou como estava.")).toBeVisible();
    await expect(livres(peca(page, VELA))).toHaveText("2");
    expect(await estado(page)).toBeNull(); // volta ao que havia antes: nada salvo
    await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);
  });

  test("não vende mais do que há: mostra o erro e não mexe no estoque", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await peca(page, VELA).getByRole("button", { name: "Vendi: " + VELA }).click();
    const d = dialogo(page, "Vendi uma peça");
    const quantidade = d.getByRole("textbox", { name: "Quantas peças?" });
    await d.getByRole("button", { name: "Aumentar" }).click();
    await expect(quantidade).toHaveValue("2");
    await expect(d.getByRole("button", { name: "Aumentar" })).toBeDisabled();

    await quantidade.fill("5");
    await d.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(d.getByRole("alert")).toHaveText("Confira a quantidade de peças para esta ação.");
    await expect(d).toBeVisible();
    expect(await estado(page)).toBeNull();

    await quantidade.fill("0");
    await d.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(d.getByRole("alert")).toBeVisible();

    await d.getByRole("button", { name: "Fechar" }).click();
    await expect(d).toBeHidden();
    await expect(livres(peca(page, VELA))).toHaveText("2");
    expect(await estado(page)).toBeNull();
  });

  test("peça sem unidades livres não pode ser vendida", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await venderUma(page, "Lembrancinhas aromáticas");
    await venderUma(page, "Lembrancinhas aromáticas");
    const cartao = peca(page, "Lembrancinhas aromáticas");
    await expect(livres(cartao)).toHaveText("0");
    await expect(cartao).toContainText("acabou");
    await expect(cartao.getByRole("button", { name: /^Vendi:/ })).toBeDisabled();
    await expect(cartao.getByRole("button", { name: /^Reservar:/ })).toBeDisabled();
  });
});

test.describe("ateliê: reservas", () => {
  test("reservar, liberar e vender a reservada", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    const cartao = peca(page, VELA);
    await expect(cartao.locator(".estoque-n small")).toContainText("e 1 reservada");

    // reservar 1: 1 livre e 2 reservadas
    await cartao.getByRole("button", { name: "Reservar: " + VELA }).click();
    const reservar = dialogo(page, "Reservei uma peça");
    await reservar.getByRole("textbox", { name: "Para lembrar (opcional)" }).fill("Para a Ana");
    await reservar.getByRole("button", { name: "Confirmar reserva" }).click();
    await expect(aviso(page, `Reservado: ${VELA}.`)).toBeVisible();
    await expect(livres(cartao)).toHaveText("1");
    await expect(cartao.locator(".estoque-n small")).toContainText("e 2 reservadas");

    // liberar 1: volta para 2 livres e 1 reservada
    let ficha = await abrirFicha(page, VELA);
    await ficha.getByRole("button", { name: "Liberar reserva" }).click();
    const liberar = dialogo(page, "Liberar reserva");
    await liberar.getByRole("button", { name: "Liberar reserva" }).click();
    await expect(aviso(page, `${VELA} voltou ao estoque.`)).toBeVisible();
    await expect(livres(cartao)).toHaveText("2");
    await expect(cartao.locator(".estoque-n small")).toContainText("e 1 reservada");

    // vender a reservada: sai das reservadas, livres não mudam
    ficha = await abrirFicha(page, VELA);
    await ficha.getByRole("button", { name: "Vendi a reservada" }).click();
    const vender = dialogo(page, "Vendi a peça reservada");
    await vender.getByRole("button", { name: "Confirmar venda" }).click();
    await expect(aviso(page, `Venda registrada: ${VELA}.`)).toBeVisible();
    await expect(livres(cartao)).toHaveText("2");
    await expect(cartao.locator(".estoque-n small")).toHaveCount(0);

    // a ficha já não oferece ações de reserva
    ficha = await abrirFicha(page, VELA);
    await expect(ficha.getByRole("button", { name: "Liberar reserva" })).toHaveCount(0);
    await ficha.getByRole("button", { name: "Fechar" }).click();

    const salvo = await estado(page);
    expect(salvo.sales[0]).toMatchObject({ name: VELA, qty: 1 });

    await abrir(page, "atelie/historico");
    const linhas = page.locator(".dias");
    await expect(linhas).toContainText("Reserva vendida");
    await expect(linhas).toContainText("Reserva liberada");
    await expect(linhas).toContainText("Reserva realizada");
  });

  test("a atenção do resumo leva às peças reservadas", async ({ page }) => {
    await abrir(page, "atelie/resumo");
    await page.getByRole("button", { name: /peças reservadas/ }).click();
    await expect(page).toHaveURL(/#atelie\/pecas\/reservadas$/);
    await expect(page.getByRole("button", { name: "Reservadas" })).toHaveAttribute("aria-pressed", "true");
    // seed: amor-delicado, english-pear-kit e mystic têm 1 reservada
    await expect(page.locator("ul.estoque > li")).toHaveCount(3);
  });
});

test.describe("ateliê: corrigir estoque", () => {
  test("o ajuste exige um motivo", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    const ficha = await abrirFicha(page, VELA);
    await ficha.getByRole("button", { name: "Corrigir estoque" }).click();
    const d = dialogo(page, "Corrigir estoque");
    await d.getByRole("textbox", { name: "Quantas você tem de verdade?" }).fill("5");
    await d.getByRole("button", { name: "Guardar correção" }).click();
    await expect(d.getByRole("alert")).toHaveText("Conte o motivo do ajuste.");
    expect(await estado(page)).toBeNull();

    await d.getByRole("button", { name: "Contei de novo" }).click();
    await expect(d.getByRole("button", { name: "Contei de novo" })).toHaveAttribute("aria-pressed", "true");
    await d.getByRole("button", { name: "Guardar correção" }).click();
    await expect(aviso(page, "Estoque corrigido.")).toBeVisible();
    await expect(livres(peca(page, VELA))).toHaveText("5");

    const salvo = await estado(page);
    expect(salvo.history[0]).toMatchObject({ kind: "ajuste", note: "Contei de novo", amount: "+3 un" });
  });

  test("o ajuste também aceita um motivo escrito e recusa a mesma quantidade", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    const ficha = await abrirFicha(page, VELA);
    await ficha.getByRole("button", { name: "Corrigir estoque" }).click();
    const d = dialogo(page, "Corrigir estoque");
    await d.getByRole("textbox", { name: "Ou escreva o motivo" }).fill("Quebrou no transporte");
    await d.getByRole("button", { name: "Guardar correção" }).click();
    await expect(d.getByRole("alert")).toHaveText("Esta já é a quantidade registrada.");
    await d.getByRole("textbox", { name: "Quantas você tem de verdade?" }).fill("1");
    await d.getByRole("button", { name: "Guardar correção" }).click();
    await expect(livres(peca(page, VELA))).toHaveText("1");
  });
});

test.describe("ateliê: cadastrar e editar peça", () => {
  test("cadastra uma peça em 2 etapas e depois edita", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await page.getByRole("button", { name: "Cadastrar peça" }).click();
    const d = dialogo(page, "Cadastrei uma peça");
    await expect(d).toContainText("Etapa 1 de 2");
    await d.getByRole("textbox", { name: "Nome da peça" }).fill("Vela de Teste");
    await d.getByRole("combobox", { name: "Tipo" }).selectOption("Wax melts");
    await d.getByRole("button", { name: "Continuar" }).click();

    await expect(d).toContainText("Etapa 2 de 2");
    await d.getByRole("button", { name: "Voltar" }).click();
    await expect(d).toContainText("Etapa 1 de 2");
    await expect(d.getByRole("textbox", { name: "Nome da peça" })).toHaveValue("Vela de Teste");
    await d.getByRole("button", { name: "Continuar" }).click();

    await d.getByRole("textbox", { name: "Quantas estão prontas?" }).fill("4");
    await d.getByRole("textbox", { name: "Preço de venda" }).fill("45,90");
    await d.getByRole("textbox", { name: /Quanto custou fazer/ }).fill("20,00");
    await d.getByRole("button", { name: "Cadastrar peça" }).click();
    await expect(d).toBeHidden();
    await expect(aviso(page, "Vela de Teste entrou no estoque.")).toBeVisible();

    const cartao = peca(page, "Vela de Teste");
    await expect(livres(cartao)).toHaveText("4");
    await expect(page.locator("ul.estoque > li")).toHaveCount(12);

    // persiste
    await page.reload();
    await expect(livres(peca(page, "Vela de Teste"))).toHaveText("4");

    // edita
    const ficha = await abrirFicha(page, "Vela de Teste");
    await expect(ficha).toContainText("R$ 45,90");
    await ficha.getByRole("button", { name: "Editar" }).click();
    const edicao = dialogo(page, "Editar peça");
    await edicao.getByRole("textbox", { name: "Nome da peça" }).fill("Vela Editada");
    await edicao.getByRole("button", { name: "Continuar" }).click();
    await expect(edicao.getByRole("textbox", { name: "Quantas estão prontas?" })).toHaveCount(0);
    await edicao.getByRole("textbox", { name: "Preço de venda" }).fill("50,00");
    await edicao.getByRole("button", { name: "Guardar alterações" }).click();
    await expect(aviso(page, "Peça atualizada.")).toBeVisible();

    await expect(peca(page, "Vela de Teste")).toHaveCount(0);
    await expect(livres(peca(page, "Vela Editada"))).toHaveText("4");
    const nova = await abrirFicha(page, "Vela Editada");
    await expect(nova).toContainText("R$ 50,00");
    await expect(nova).toContainText("R$ 20,00");
  });

  test("cadastro sem preço é recusado com mensagem", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await page.getByRole("button", { name: "Cadastrar peça" }).click();
    const d = dialogo(page, "Cadastrei uma peça");
    await d.getByRole("textbox", { name: "Nome da peça" }).fill("Sem preço");
    await d.getByRole("button", { name: "Continuar" }).click();
    await d.getByRole("textbox", { name: "Preço de venda" }).fill("abc");
    await d.getByRole("button", { name: "Cadastrar peça" }).click();
    await expect(d.getByRole("alert")).toContainText("Confira o campo");
    expect(await bruto(page)).toBeNull();
  });

  test("a busca e o filtro de tipo da lista de peças", async ({ page }) => {
    await abrir(page, "atelie/pecas");
    await page.getByRole("searchbox", { name: "Buscar peça" }).fill("pear");
    await expect(page.locator("ul.estoque > li")).toHaveCount(3);
    await page.getByRole("searchbox", { name: "Buscar peça" }).fill("zzz");
    await expect(page.getByText("Nenhuma peça encontrada.")).toBeVisible();
    await page.getByRole("button", { name: "Mostrar todas" }).click();
    await expect(page.locator("ul.estoque > li")).toHaveCount(11);
    await page.getByRole("combobox", { name: "Tipo de peça" }).selectOption("Wax melts");
    await expect(page.locator("ul.estoque > li")).toHaveCount(1);
    await page.getByRole("combobox", { name: "Tipo de peça" }).selectOption("");
    await page.getByRole("button", { name: "Poucas unidades" }).click();
    // livres <= 2: amor-delicado, lembrancinhas e vela-surpresa
    await expect(page.locator("ul.estoque > li")).toHaveCount(3);
  });
});
