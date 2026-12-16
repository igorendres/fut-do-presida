# Fut do Presida

Gerenciador de peladas Fut7 — monorepo `server` + `web` (entry serverless em `api/`).

## Stack

| App | Stack |
| --- | --- |
| `server` | Node.js, TypeScript, Express 5, Zod 4, Prisma 6 + PostgreSQL (Supabase) |
| `web` | Vite, React 19, TypeScript, Tailwind CSS (dark), shadcn/ui, React Router |
| Deploy | Vercel (função serverless `/api` + SPA estática) |

## Setup

```bash
npm install
# npm 12 bloqueia scripts de instalação por padrão:
npm install-scripts approve @prisma/client prisma @prisma/engines esbuild

cp server/.env.example server/.env   # preencha DATABASE_URL do Supabase
cp web/.env.example web/.env         # preencha VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
npm run db:setup               # migrate deploy + seed
```

`.env` fica em `server/.env`. Banco: projeto **Supabase** (PostgreSQL). O SQLite antigo (`server/prisma/dev.db`) ficou obsoleto e pode ser apagado.

### Autenticação (Supabase Auth + Google)

Login com Google protege o app inteiro: sem sessão o `/web` redireciona para `/login` e **toda** rota `/api` exige `Authorization: Bearer <token>` validado no Supabase.

1. **Supabase → Authentication → Providers → Google**: ative e configure OAuth (Google Cloud Console: OAuth client Web, redirect `https://SEU-PROJETO.supabase.co/auth/v1/callback`).
2. **Supabase → Authentication → URL Configuration**: adicione `http://localhost:5173` e `https://seu-projeto.vercel.app` em *Redirect URLs*.
3. **Supabase → Storage**: crie bucket público `avatars` (ou defina `SUPABASE_AVATARS_BUCKET`).
4. Variáveis de ambiente:

| Onde | Variável | Valor |
| --- | --- | --- |
| server / Vercel | `SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
| server / Vercel | `SUPABASE_SERVICE_ROLE_KEY` | Service Role key (Settings → API) |
| server / Vercel | `SUPABASE_AVATARS_BUCKET` | opcional, padrão `avatars` |
| web / Vercel | `VITE_SUPABASE_URL` | mesma URL do projeto |
| web / Vercel | `VITE_SUPABASE_ANON_KEY` | Anon key (Settings → API) |

**Vínculo por e-mail:** ao entrar, `GET /api/auth/me` procura jogador com o e-mail do Google no grupo ativo (case-insensitive). Achou → histórico inteiro preservado. Não achou → `/onboarding` cria o perfil com 4 campos (Nome, Apelido, E-mail do Google, Posição: GOL/ZAG/LAT/MEI/ATA). Só o dono do perfil (mesmo e-mail) pode editar nome/apelido/posição/foto.

## Scripts

```bash
npm run dev:api     # http://localhost:3333
npm run dev:web     # http://localhost:5173 (proxy /api -> 3333)
npm run db:generate # regenera Prisma Client
npm run db:migrate  # aplica migrations (prisma migrate deploy)
npm run db:seed     # popula dados de teste
npm run db:setup    # migrate + seed
npm run build       # generate + build api + build web (usado na Vercel)
npm run build:web   # só typecheck + build do web
```

## Estrutura

```
api/
  index.ts              # entry serverless da Vercel (único arquivo em api/; importa de ../server)
  tsconfig.json         # typecheck do entry
server/
  prisma/schema.prisma   # Group, Season, Player, Match, MatchPlayer, Achievement
  prisma/migrations/     # migrations PostgreSQL (0_init)
  prisma/seed.ts         # Fut do Presida + Temporada 2026 + 15 jogadores + 4 partidas
  prisma.config.ts       # config do Prisma CLI (seed)
  src/schemas/           # schemas Zod compartilháveis (enums, group, season, player, match, achievement, ranking, stats)
  src/routes/            # define endpoints e injeta controllers
  src/controllers/       # parse Zod + status HTTP
  src/services/          # regras de negócio (ranking, partidas, stats, balanceamento)
  src/repositories/      # acesso ao Prisma
  src/app.ts             # app Express (cors, json, erros, 404)
  src/server.ts          # bootstrap (dev local)
web/
  src/components/layout/ # AppShell, TopHeader, BottomNav (4 abas)
  src/components/ui/     # primitivos shadcn/ui (button, card, badge, avatar)
  src/pages/             # Ranking, Partidas, Estatísticas, Configurações
vercel.json              # installCommand/buildCommand/outputDirectory + rewrites (/api/* -> função, SPA fallback)
```

## Endpoints

### Ranking
- `GET /api/ranking?seasonId=&sortBy=wins|goals|assists` — J, V, E, D, G, A, posição, `isLastMatchMvp`.

### Partidas
- `GET /api/matches?seasonId=` — temporada ativa por padrão, data desc.
- `POST /api/matches` — cria partida (escalação opcional).
- `GET /api/matches/:id` — escalação por time com gols/assistências.
- `PATCH /api/matches/:id` — edita data/local/status/placar/MVP.
- `PATCH /api/matches/:id/finish` — encerra com placar (+ MVP e estatísticas opcionais).
- `PUT /api/matches/:id/teams` — define escalação manual.
- `POST /api/matches/:id/teams/auto-balance` — balanceia por posição/nível (`playerIds`, `teamSize` opcionais).
- `DELETE /api/matches/:id`.

### Estatísticas
- `GET /api/stats?seasonId=&month=YYYY-MM&playerId=` — comparativo BRANCO x PRETO + stats individuais, forma recente, MVPs e progresso de conquistas.

### Autenticação
- `GET /api/auth/me` — valida o token e devolve `{ email, player, needsOnboarding }` (vínculo por e-mail no grupo ativo).
- `POST /api/auth/onboarding` — cria o perfil inicial `{ name, nickname, position }` já vinculado ao e-mail do Google (idempotente: se o jogador do e-mail existir, devolve ele).

### Jogadores
- `GET /api/players?groupId=&position=&type=`
- `GET /api/players/:id`
- `POST /api/players`
- `PATCH /api/players/:id`
- `PATCH /api/players/:id/profile` — dono apenas (nome, apelido, posição, avatar).
- `POST /api/players/:id/avatar` — dono apenas; multipart `file` (JPG/PNG/WEBP, ≤ 2 MB, assinatura de bytes validada) → Supabase Storage `avatars/:id/avatar.*`.
- `DELETE /api/players/:id`

### Grupos
- `GET /api/groups`
- `POST /api/groups`
- `GET /api/groups/active`
- `GET /api/groups/:id`
- `PATCH /api/groups/:id`
- `PATCH /api/groups/:id/activate` — troca o grupo ativo (desativa os demais).

## Deploy (Supabase + Vercel)

### 1. Supabase (banco de dados)
1. Crie o projeto em [supabase.com](https://supabase.com) (free tier).
2. Em **Connect → Database**, copie a **Transaction pooler** (porta `6543`, formato `postgresql://postgres.REF:senha@...pooler.supabase.com:6543/postgres?sslmode=require`).
3. Preencha `server/.env` (`DATABASE_URL`) e rode localmente:
   ```bash
   npm run db:setup   # cria as tabelas (migration 0_init) + seed
   ```
4. Para plugar uma UI de admin depois, use o SQL Editor com o mesmo schema.

> Serverless (Vercel) deve usar o **pooler transaction** (6543). A direct connection (5432) serve para dev local.

### 2. Vercel (aplicação)
1. Suba o repositório para o GitHub e importe o projeto na Vercel (framework preset: **Other**, root directory: vazio).
2. Em **Environment Variables**, adicione:
   - `DATABASE_URL` = mesma string do pooler Supabase
   - `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (validação de token e upload de fotos)
   - `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (build do front)
   - `CORS_ORIGIN` = `https://seu-projeto.vercel.app` (opcional; same-origin por padrão)
3. Deploy. A `installCommand` do `vercel.json` roda `npm install` e a `buildCommand`
   roda `npm run build` (Prisma generate + `tsc` da API + build do Vite) e depois:
   - `api/index.ts` (entry único em `/api`) vira a função serverless que serve tudo em `/api/*`;
   - `web/dist/**` vira os arquivos estáticos da SPA (fallback `index.html` via rewrites).
4. Rode o seed uma vez no ambiente novo (local com `DATABASE_URL` de produção, ou via SQL Editor).

### 3. Comandos úteis
```bash
npx vercel           # deploy de preview
npx vercel --prod    # deploy de produção
npm run db:migrate   # aplica migrations pendentes
```

## Observações

Domínios fechados (`position`, `type`, `role`, `status`, `team`, `tier`) usam `String` no banco e são validados por Zod em `server/src/schemas/enums.ts` (padrão mantido do SQLite para o PostgreSQL).

## Seed

- Grupo **Fut do Presida**
- Temporada **2026** ativa
- 15 jogadores (Bressan, Igor, Prisco, Cargo, Fresh, Lipera, Tico de Ouro, Antonio, Bocuoita, Lukaku, Lipmalvadinh, João, Castilho, Pedro, Unhamen)
- 3 partidas finalizadas (07/11, 21/11, 05/12) + 1 agendada (19/12)
- Conquistas: Iluminado, Garçom, Muro, Artilheiro
