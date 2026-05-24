export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Titanbay Private Markets API',
    version: '1.0.0',
    description:
      'Core endpoints match the official spec. Pagination and idempotency are optional extensions.',
  },
  servers: [{ url: 'http://localhost:3000' }],
  paths: {
    '/health': { get: { summary: 'Health check' } },
    '/funds': {
      get: { summary: 'List funds' },
      post: { summary: 'Create fund' },
      put: { summary: 'Update fund' },
    },
    '/funds/{id}': { get: { summary: 'Get fund' } },
    '/investors': { get: { summary: 'List investors' }, post: { summary: 'Create investor' } },
    '/funds/{fund_id}/investments': {
      get: { summary: 'List investments' },
      post: { summary: 'Create investment' },
    },
  },
};
