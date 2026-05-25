import { randomUUID } from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { getEnv } from './lib/env';
import { logger } from './lib/logger';
import { AppError } from './lib/errors';
import { Messages } from './lib/messages';
import { ZodError } from 'zod';
import { zodToAppError } from './lib/zod-error';
import { idempotencyMiddleware } from './middleware/idempotency';
import { fundsRouter } from './routes/funds';
import { investorsRouter } from './routes/investors';
import { investmentsRouter } from './routes/investments';
import { healthRouter } from './routes/health';
import { openApiDocument, swaggerUiOptions } from './openapi/index';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req.headers['x-request-id'] as string) ?? randomUUID(),
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      serializers: {
        req: (req) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
      },
    }),
  );

  app.use(helmet());

  const corsOrigin = env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',');
  app.use(cors({ origin: corsOrigin }));

  if (env.NODE_ENV !== 'test' && env.RATE_LIMIT_ENABLED) {
    app.use(
      rateLimit({
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        max: env.RATE_LIMIT_MAX,
        standardHeaders: true,
        legacyHeaders: false,
      }),
    );
  }

  app.use(
    express.json({
      limit: '100kb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.use((err: unknown, _req: Request, _res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      next(new AppError(400, Messages.INVALID_JSON));
      return;
    }
    next(err);
  });

  app.use(idempotencyMiddleware);

  app.use('/health', healthRouter);
  app.use('/funds', fundsRouter);
  app.use('/investors', investorsRouter);
  app.use('/funds/:fund_id/investments', investmentsRouter);

  if (env.NODE_ENV !== 'production') {
    app.get('/openapi.json', (_req, res) => {
      res.json(openApiDocument);
    });
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, swaggerUiOptions));
  }

  app.use((_req, _res, next) => {
    next(new AppError(404, Messages.NOT_FOUND));
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      try {
        zodToAppError(err);
      } catch (appErr) {
        if (appErr instanceof AppError) {
          res.status(appErr.statusCode).json({ error: appErr.message });
          return;
        }
      }
    }
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    logger.error({ err }, 'Unhandled error');
    res.status(500).json({ error: Messages.INTERNAL_ERROR });
  });

  return app;
}
