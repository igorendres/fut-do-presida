// Entry serverless da Vercel (rotas /api/* e /health -> /api/index).
// ÚNICO arquivo permitido dentro de /api: a Vercel cria uma serverless
// function por arquivo .ts/.js nesse diretório (limite de 12 no plano Hobby).
// O workspace da API vive em /server e é compilado por `npm run build`.
import { createApp } from '../server/dist/app.js';

export default createApp();
