# Greek HomeDecor

Protótipo estático em React, Vite e TypeScript. O site público apresenta os produtos reais fotografados nas referências. O painel **Meu Ateliê** usa dados fictícios para demonstrar vendas, reservas, compras e produção.

## Executar

Use Node.js 24 e pnpm 11.25.0. Na pasta do projeto:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Execute `pnpm test` para verificar as regras de estoque e `pnpm build` para gerar a pasta `dist`. Use `pnpm preview` para abrir o build localmente.

## Publicar no GitHub Pages

Envie os arquivos do projeto para a branch `main` de um repositório público. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions**. Execute o workflow **Publicar no GitHub Pages** na aba Actions ou envie um novo commit. O endereço publicado aparece no ambiente `github-pages`.

O caminho base relativo e as rotas com `#` permitem hospedar em uma subpasta e atualizar páginas internas. Os recortes estão em `public/assets/`.

## Configurar contato e demonstração

Defina `whatsapp` em `public/contato.json` com o número oficial completo, incluindo país e DDD, apenas dígitos. Enquanto estiver vazio, a vitrine informa a pendência e oferece o Instagram.

O painel é aberto e destinado a exemplos. Os registros e as fotos reduzidas são gravados em localStorage no navegador. Não há sincronização, envio de dados ou garantia de recuperação após limpeza. **Restaurar demonstração** repõe os exemplos iniciais. Os valores das receitas são ilustrativos.
