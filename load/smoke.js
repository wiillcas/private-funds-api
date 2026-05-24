import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/health`);
  check(health, { 'health status 200': (r) => r.status === 200 });

  const funds = http.get(`${BASE_URL}/funds`);
  check(funds, { 'list funds 200': (r) => r.status === 200 });

  const payload = JSON.stringify({
    name: `k6 Fund ${__VU}-${__ITER}`,
    vintage_year: 2024,
    target_size_usd: 1000000,
    status: 'Fundraising',
  });
  const created = http.post(`${BASE_URL}/funds`, payload, {
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': `k6-${__VU}-${__ITER}`,
    },
  });
  check(created, { 'create fund 201': (r) => r.status === 201 });

  sleep(1);
}
