import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { registerPaths } from './register-paths';

const SPEC_URL =
  'https://storage.googleapis.com/interview-api-doc-funds.wearebusy.engineering/index.html';

function buildDocument() {
  const registry = new OpenAPIRegistry();
  registerPaths(registry);

  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'Titanbay Private Markets API',
      version: '1.0.0',
      description: [
        'REST API for private market **funds**, **investors**, and **investments**.',
        '',
        `This implementation follows the [official take-home spec](${SPEC_URL}).`,
        '',
        '### Extensions',
        '| Feature | How to use |',
        '|---------|------------|',
        '| **Idempotency** | `Idempotency-Key` header on POST (24h replay for 2xx only) |',
        '| **Fund cap** | Total `amount_usd` per fund ≤ `target_size_usd` |',
        '| **One LP per fund** | Unique `(investor_id, fund_id)` |',
        '| **Status transitions** | `Fundraising → Investing → Closed` only |',
        '',
        '### Errors',
        'All errors: `{ "error": "<message>" }`',
      ].join('\n'),
      contact: {
        name: 'API Support',
      },
    },
    servers: [{ url: 'http://localhost:3000', description: 'Local development' }],
    tags: [
      { name: 'Health', description: 'Operational endpoints' },
      { name: 'Funds', description: 'Fund management' },
      { name: 'Investors', description: 'Investor management' },
      { name: 'Investments', description: 'Investments linked to a fund' },
    ],
  });
}

export const openApiDocument = buildDocument();

export const swaggerUiOptions = {
  customSiteTitle: 'Titanbay Private Markets API',
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info .title { font-size: 1.6em }
  `,
  swaggerOptions: {
    docExpansion: 'list',
    defaultModelsExpandDepth: 2,
    displayRequestDuration: true,
    tryItOutEnabled: true,
    persistAuthorization: false,
  },
};
