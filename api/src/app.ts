import { Prisma } from '@prisma/client';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from './lib/errors.js';
import { registerRoutes } from './routes/index.js';

function handlePrismaError(error: Prisma.PrismaClientKnownRequestError): { status: number; message: string } | null {
  if (error.code === 'P2002') {
    return { status: 409, message: 'Registro duplicado' };
  }
  if (error.code === 'P2025') {
    return { status: 404, message: 'Registro não encontrado' };
  }
  return null;
}

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'fut-do-presida-api' });
  });

  registerRoutes(app);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
  });

  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      res.status(400).json({ error: 'Dados inválidos', issues: error.issues });
      return;
    }

    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message, details: error.details });
      return;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const handled = handlePrismaError(error);
      if (handled) {
        res.status(handled.status).json({ error: handled.message });
        return;
      }
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      res.status(400).json({ error: 'Dados inválidos para o banco' });
      return;
    }

    console.error('[api] erro não tratado', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  };

  app.use(errorHandler);

  return app;
}
