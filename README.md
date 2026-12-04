# Assinatura Academia — Web

Front-end em Next.js. A API fica em
[assinatura-academia-api](https://github.com/guilhermecesarlopes/assinatura-academia-api); os contratos
(`@assinatura-academia/contracts`) são instalados via Git daquele repositório.

## Começar

```bash
corepack enable
pnpm install
cp .env.example .env.local        # NEXT_PUBLIC_API_URL
pnpm dev                          # web: :3000 (suba a API em :8787)
```

## Comandos

| Comando                                      | O que faz                      |
| -------------------------------------------- | ------------------------------ |
| `pnpm dev`                                   | sobe o front                   |
| `pnpm typecheck`                             | checagem de tipos              |
| `pnpm build`                                 | build de produção              |
| `pnpm update @assinatura-academia/contracts` | puxa a versão nova do contrato |

## Ambientes

| Ambiente    | API                                                                     |
| ----------- | ----------------------------------------------------------------------- |
| dev (local) | http://localhost:8787                                                   |
| staging     | https://assinatura-academia-api-staging.guilherme-lopes-08a.workers.dev |
| production  | https://assinatura-academia-api.guilherme-lopes-08a.workers.dev         |

**Proxy da API:** o navegador chama `/api/*` no próprio site e o Next repassa para a API
(`next.config.ts`). Assim o cookie de login é do mesmo domínio do site.

**Áreas:** `/entrar`, `/criar-conta`, `/conta` (manda cada um para o painel certo), `/admin` (só admin),
`/academia/[gymId]` (equipe da academia; a recepção vê só a fila).

Deploy (Cloudflare Workers via OpenNext): push em `main` → staging; produção pelo workflow **Deploy**
(manual, com aprovação). Front em staging: https://assinatura-academia-web-staging.guilherme-lopes-08a.workers.dev.
O build do OpenNext não roda bem no Windows (symlinks); localmente use `pnpm dev`.

Regras do projeto: [CLAUDE.md](CLAUDE.md).
