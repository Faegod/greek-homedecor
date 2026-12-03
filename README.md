# Greek HomeDecor

Vitrine e painel **Meu Ateliê** da Greek HomeDecor, ateliê artesanal de Brasília. É um protótipo estático em React, Vite e TypeScript, sem servidor: tudo o que se registra fica no navegador de quem usa.

![Início da vitrine](docs/apresentacao/01-vitrine.webp)

## Executar

Use Node.js 24 e pnpm 11.25.0. Na pasta do projeto:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| Comando        | O que faz                                                      |
| -------------- | -------------------------------------------------------------- |
| `pnpm dev`     | abre o projeto para desenvolvimento                            |
| `pnpm test`    | confere as regras do ateliê (estoque, vendas, preço, cópia)    |
| `pnpm build`   | confere os tipos e gera a pasta `dist`                         |
| `pnpm preview` | abre a versão gerada                                           |
| `pnpm e2e`     | usa o site como uma pessoa usaria, em computador e celular     |

`pnpm e2e` usa o Google Chrome instalado na máquina.

## O que dá para mostrar

**Vitrine** — abertura curta (uma vez por visita), cena em que o olho do logotipo vira uma vela conforme a página rola, oito coleções, catálogo com busca, filtros e favoritos, página de cada peça com foto ampliada, "Encontre o aroma do seu momento", "Monte seu presente", o ateliê e contato.

**Meu Ateliê** — resumo com seis atalhos, peças prontas por fotografia (vender, reservar, liberar, ajustar com motivo), dinheiro parado, materiais com três alertas, receitas e fabricação, lista de compras, vendas, calculadora de preço, histórico, cópia de segurança e o passeio "Conheça seu novo ateliê".

## Direção de arte

O olho grego do selo é uma vela vista de cima: cobalto é o vidro, marfim é a cera, azul-céu é o aroma e preto é o pavio. Dele saem as quatro formas de movimento, centralizadas em `src/tokens.css` e `src/motion.ts`: **olho** (abre em círculo), **arco** (sobe como porta), **meandro** (se desenha) e **aroma** (ondula). Não há biblioteca de animação; são usados CSS, View Transitions e uma pequena cena ligada à rolagem. Com `prefers-reduced-motion`, as cenas aparecem prontas.

## Organização

| Lugar                  | Conteúdo                                                     |
| ---------------------- | ------------------------------------------------------------ |
| `src/stock.ts`         | regras do ateliê, sem interface                              |
| `src/seed.ts`          | exemplos fictícios da demonstração                           |
| `src/store.ts`         | gravação no navegador, desfazer e estoque de treino          |
| `src/catalog.ts`       | peças, coleções e momentos da vitrine                        |
| `src/vitrine/`         | páginas públicas                                             |
| `src/painel/`          | seções do Meu Ateliê                                         |
| `src/forms.tsx`        | formulários do painel                                        |
| `src/tour.tsx`         | passeio guiado                                               |
| `tests/` e `e2e/`      | testes das regras e testes no navegador                      |
| `scripts/fotos.py`     | prepara `public/assets/hd` a partir das fotografias originais |

As fotografias originais continuam em `public/assets/`. O script só corta e amplia (sem inteligência artificial e sem criar detalhes); precisa de Python com Pillow.

## Contato e demonstração

Defina `whatsapp` em `public/contato.json` com o número oficial completo, incluindo país e DDD, apenas dígitos. Enquanto estiver vazio, a vitrine avisa e oferece o Instagram. Nenhuma mensagem é enviada sozinha.

O painel é uma demonstração aberta: use apenas exemplos. Os registros e as fotos reduzidas ficam no `localStorage`, não são sincronizados e podem se perder se o navegador for limpo. **Guardar e restaurar** baixa e traz uma cópia, e **Restaurar demonstração** repõe os exemplos iniciais. Preços, custos, quantidades e receitas são fictícios.

## Publicar no GitHub Pages

Só depois da aprovação:

1. Abra um pull request de `feature/premium-atelier-experience` para `main` e revise.
2. Faça o merge. O workflow **Publicar no GitHub Pages** roda a cada envio para `main`: instala, testa, gera e publica.
3. Em **Settings → Pages → Build and deployment**, a origem deve ser **GitHub Actions**.
4. O endereço aparece no ambiente `github-pages`.

Para voltar à versão anterior, reverta o merge. O caminho base relativo e as rotas com `#` permitem hospedar em subpasta e recarregar páginas internas.
