# Projeto: Fut do Presida (Gerenciador de Peladas Fut7)

## Skills e Modo de Resposta (OBRIGATÓRIO)
- Ative e mantenha a skill `caveman` em TODAS as respostas (máxima concisão, sem enrolação, sem introduções/conclusões dispensáveis).
- Aplique `skill-clean-code` em todo código TypeScript/Node/React (SRP, early return, funções pequenas, zero `any`, validação Zod).
- Aplique `shadcn/ui` e `vercel-react-best-practices` na interface React.
- Aplique `shadcn/ui`, `vercel-react-best-practices` e `ui-styling` na interface React.

## Stack e Regras Visuais
- Monorepo: `/web` (React + Vite + TypeScript + Tailwind + shadcn/ui) e `/server` (Node.js + Express + TypeScript + Zod + Prisma + PostgreSQL/Supabase), com entry serverless `api/index.ts` (único arquivo em `/api` — a Vercel cria 1 function por arquivo lá, limite 12 no Hobby). Deploy na Vercel via `vercel.json` (rewrites `/api/*` → função + SPA estática).
- Dark mode padrão (`#0B0E11` fundo, `#11161D` cards, `#1E2530` bordas).
- Cores e escudos dos times são dinâmicos por grupo (padrão: Time Principal "Branco" `#ffffff` e Time Secundário "Preto" `#daa520`), propagados via variáveis CSS para todas as telas e gráficos/badges de time.