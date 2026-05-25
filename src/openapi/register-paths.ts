import { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  CreateFundBody,
  CreateInvestmentBody,
  CreateInvestorBody,
  ErrorResponse,
  Fund,
  FundListSpec,
  HealthDegraded,
  HealthOk,
  Investment,
  InvestmentListSpec,
  Investor,
  InvestorListSpec,
  PaginatedFunds,
  PaginatedInvestments,
  PaginatedInvestors,
  UpdateFundBody,
  fundIdParam,
  fundIdPathParam,
  idempotencyHeader,
  paginationQueryParams,
} from './components';

const SPEC_LINK =
  'https://storage.googleapis.com/interview-api-doc-funds.wearebusy.engineering/index.html';

export function registerPaths(registry: OpenAPIRegistry): void {
  registry.registerPath({
    method: 'get',
    path: '/health',
    tags: ['Health'],
    summary: 'Readiness health check',
    description: 'Returns **200** when the database is reachable, **503** otherwise.',
    responses: {
      200: {
        description: 'Service healthy',
        content: { 'application/json': { schema: HealthOk } },
      },
      503: {
        description: 'Database unavailable',
        content: { 'application/json': { schema: HealthDegraded } },
      },
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/funds',
    tags: ['Funds'],
    summary: 'List funds',
    description: `Returns all funds sorted by \`created_at\` descending.

**Spec mode** (no query params): \`200\` with a JSON **array**.

**Pagination extension** (\`limit\` and/or \`cursor\`): \`200\` with \`{ data, next_cursor }\`.

Official spec: ${SPEC_LINK}`,
    parameters: paginationQueryParams,
    responses: {
      200: {
        description: 'Fund list (array or paginated object)',
        content: {
          'application/json': {
            schema: z.union([FundListSpec, PaginatedFunds]),
          },
        },
      },
      400: {
        description: 'Invalid limit or cursor',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/funds',
    tags: ['Funds'],
    summary: 'Create fund',
    description: `Creates a new fund. Server assigns \`id\` and \`created_at\`.

Official spec: ${SPEC_LINK}`,
    parameters: [idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateFundBody } } } },
    responses: {
      201: {
        description: 'Fund created',
        content: { 'application/json': { schema: Fund } },
      },
      400: {
        description: 'Validation error',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      409: {
        description: 'Idempotency key reused with different payload',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'put',
    path: '/funds',
    tags: ['Funds'],
    summary: 'Update fund (full replace)',
    description: `Full replace of a fund. All mutable fields are required.

**Business rules:**
- \`target_size_usd\` cannot be less than the sum of existing investments (**400**).
- \`status\` may only move forward: \`Fundraising → Investing → Closed\`. Same-status updates are allowed; backwards transitions return **400**.
- \`created_at\` is unchanged.

Note: \`PUT /funds\` with \`id\` in the body (not \`PUT /funds/{id}\`), per the official spec.`,
    request: { body: { content: { 'application/json': { schema: UpdateFundBody } } } },
    responses: {
      200: {
        description: 'Fund updated',
        content: { 'application/json': { schema: Fund } },
      },
      400: {
        description: 'Validation error, target below commitments, or invalid status transition',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      404: {
        description: 'Fund not found',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/funds/{id}',
    tags: ['Funds'],
    summary: 'Get fund by ID',
    parameters: [fundIdParam],
    responses: {
      200: {
        description: 'Fund found',
        content: { 'application/json': { schema: Fund } },
      },
      400: {
        description: 'Invalid UUID',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      404: {
        description: 'Fund not found',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/investors',
    tags: ['Investors'],
    summary: 'List investors',
    description: 'Same list/pagination behaviour as `GET /funds`. Emails are stored lowercase.',
    parameters: paginationQueryParams,
    responses: {
      200: {
        description: 'Investor list',
        content: {
          'application/json': {
            schema: z.union([InvestorListSpec, PaginatedInvestors]),
          },
        },
      },
      400: {
        description: 'Invalid limit or cursor',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/investors',
    tags: ['Investors'],
    summary: 'Create investor',
    description: 'Email is normalized to lowercase. Duplicate emails return **409**.',
    parameters: [idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateInvestorBody } } } },
    responses: {
      201: {
        description: 'Investor created',
        content: { 'application/json': { schema: Investor } },
      },
      400: {
        description: 'Validation error',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      409: {
        description: 'Email already registered or idempotency conflict',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/funds/{fund_id}/investments',
    tags: ['Investments'],
    summary: 'List investments for a fund',
    description: 'Returns **404** if the fund does not exist (not an empty array).',
    parameters: [fundIdPathParam, ...paginationQueryParams],
    responses: {
      200: {
        description: 'Investment list',
        content: {
          'application/json': {
            schema: z.union([InvestmentListSpec, PaginatedInvestments]),
          },
        },
      },
      400: {
        description: 'Invalid fund_id, limit, or cursor',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      404: {
        description: 'Fund not found',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/funds/{fund_id}/investments',
    tags: ['Investments'],
    summary: 'Create investment',
    description: `Records a commitment from an investor to a fund.

**Business rules:**
- Fund must exist (**404**); investor must exist (**404**).
- Fund **Closed** → **400** (\`Fund is closed to new investments\`).
- \`amount_usd\` must be > 0; \`investment_date\` cannot be in the future or before the fund \`vintage_year\`.
- Total invested cannot exceed \`target_size_usd\` (**400**).
- At most **one** investment per (investor, fund) pair (**409**).`,
    parameters: [fundIdPathParam, idempotencyHeader],
    request: {
      body: { content: { 'application/json': { schema: CreateInvestmentBody } } },
    },
    responses: {
      201: {
        description: 'Investment created',
        content: { 'application/json': { schema: Investment } },
      },
      400: {
        description: 'Validation, closed fund, or cap exceeded',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      404: {
        description: 'Fund or investor not found',
        content: { 'application/json': { schema: ErrorResponse } },
      },
      409: {
        description: 'Duplicate investor+fund or idempotency conflict',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });
}
