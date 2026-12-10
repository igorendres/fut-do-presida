// Entry serverless para a Vercel (rota /api/index).
// Importa o build compilado (tsc -> dist) para o file-tracing da Vercel
// rastrear arquivos JS reais em vez de resolver .ts pela extensão .js.
import { createApp } from './dist/app.js';

export default createApp();
