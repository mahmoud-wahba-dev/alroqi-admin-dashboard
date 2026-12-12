// Full maintenance request flow (customer + staff).
//
//   npm run check:flow
//
// Set VITE_DEV_REFRESH_TOKEN in the shell env (same account is staff + unit owner).
// An optional .env.local is still read if present, but is not required.
// Creates a temporary request, walks submitted → quoted → accepted → scheduled →
// in_progress → completed, then checks customer GET + notifications list.
// OTP, staff login and setup endpoints are never called. Tokens are never printed.

import { readFileSync } from 'node:fs';

const BASE = process.env.API_BASE_URL ?? 'https://api.alroqi.sa';
const REFRESH_PATH = '/api/auth/token/refresh/';
const MARKER = `FLOW-${Date.now().toString().slice(-8)}`;

function envFile() {
  try {
    const text = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
    return Object.fromEntries(
      [...text.matchAll(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/gm)].map((m) => [m[1], m[2]]),
    );
  } catch {
    return {};
  }
}

const env = { ...envFile(), ...process.env };

async function call(path, { method = 'GET', token, body } = {}) {
  if (/\/otp\/|\/api\/auth\/admin\/(login|setup)\/|\/setup-link\//.test(path)) {
    throw new Error(`Blocked auth call: ${method} ${path}`);
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    signal: AbortSignal.timeout(20_000),
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'en',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = method === 'DELETE' && res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, json, data: json?.data, message: json?.message };
}

const totals = { PASS: 0, FAIL: 0, WARN: 0 };

function report(result, label, detail = '') {
  totals[result] += 1;
  console.log(`${result}  ${label}${detail ? `  - ${detail}` : ''}`);
}

function assertOk(label, res, expectWorkflowStatus) {
  const httpOk = res.status >= 200 && res.status < 300;
  const ok = httpOk && res.data?.status === expectWorkflowStatus;
  if (ok) report('PASS', label, `status=${res.data.status}`);
  else {
    report(
      'FAIL',
      label,
      `HTTP ${res.status} got=${res.data?.status ?? 'n/a'} expected=${expectWorkflowStatus} msg=${res.message ?? ''}`,
    );
  }
  return ok;
}

async function main() {
  console.log(`Maintenance flow check (${MARKER}) against ${BASE}\n`);

  const refreshTok = env.VITE_CUSTOMER_REFRESH_TOKEN || env.VITE_DEV_REFRESH_TOKEN;
  if (!refreshTok) {
    report('FAIL', 'auth', 'missing VITE_DEV_REFRESH_TOKEN (or VITE_CUSTOMER_REFRESH_TOKEN)');
    process.exit(1);
  }

  const refreshed = await call(REFRESH_PATH, { method: 'POST', body: { refresh: refreshTok } });
  const token = refreshed.data?.access ?? refreshed.data?.access_token;
  if (!token) {
    report('FAIL', 'auth.refresh', `HTTP ${refreshed.status}`);
    process.exit(1);
  }
  report('PASS', 'auth.refresh');

  const cats = await call('/api/maintenance/categories/', { token });
  const category =
    (Array.isArray(cats.data) ? cats.data : cats.data?.results)?.find((c) => c.is_active !== false) ??
    null;
  if (!category?.id) {
    report('FAIL', 'categories.list', 'no category available');
    process.exit(1);
  }
  report('PASS', 'categories.list', category.slug || category.name_en || category.id);

  // 1) Customer create
  const created = await call('/api/maintenance/requests/', {
    method: 'POST',
    token,
    body: {
      category: category.id,
      title: `${MARKER} flow request`,
      description: 'Automated full-flow check — safe to ignore.',
      preferred_slot: 'morning',
    },
  });
  const id = created.data?.id;
  // API may return envelope status=1 with HTTP 201/200
  if (!(created.status === 201 || created.status === 200) || !id) {
    const err = created.json?.errors?.[0]?.message ?? created.message ?? '';
    report('FAIL', '1.create', `HTTP ${created.status} ${err}`);
    process.exit(1);
  }
  report('PASS', '1.create', created.data?.reference || id);

  const adminGet = async () => call(`/api/maintenance/admin/requests/${id}/`, { token });
  const customerGet = async () => call(`/api/maintenance/requests/${id}/`, { token });

  // 2) submitted
  let got = await adminGet();
  assertOk('2.submitted', got, 'submitted');

  // 3) staff quote
  const quoted = await call(`/api/maintenance/admin/requests/${id}/quote/`, {
    method: 'POST',
    token,
    body: {
      quoted_price: '199.00',
      quote_notes: `${MARKER} quote`,
      staff_notes: 'FLOW-TEST quote',
    },
  });
  assertOk('3.quote', quoted, 'quoted');
  got = await adminGet();
  assertOk('3.quote.verify', got, 'quoted');

  // 4) customer accept
  const accepted = await call(`/api/maintenance/requests/${id}/accept/`, {
    method: 'POST',
    token,
    body: {},
  });
  assertOk('4.accept', accepted, 'accepted');
  got = await adminGet();
  assertOk('4.accept.verify', got, 'accepted');

  // 5–7) staff status advances
  for (const status of ['scheduled', 'in_progress', 'completed']) {
    const updated = await call(`/api/maintenance/admin/requests/${id}/status/`, {
      method: 'POST',
      token,
      body: { status },
    });
    assertOk(`5-7.status→${status}`, updated, status);
    got = await adminGet();
    assertOk(`5-7.verify→${status}`, got, status);
  }

  // 8) customer GET + notifications
  const cust = await customerGet();
  if (cust.status === 200 && cust.data?.status === 'completed') {
    report('PASS', '8.customer.get', `${cust.data.reference} history=${cust.data.history?.length ?? 0}`);
  } else {
    report('FAIL', '8.customer.get', `HTTP ${cust.status} status=${cust.data?.status}`);
  }

  const notif = await call('/api/notifications/', { token });
  const list = Array.isArray(notif.data) ? notif.data : notif.data?.results ?? [];
  if (notif.status === 200) {
    const related = list.filter(
      (n) =>
        n.request === id ||
        n.request_reference === created.data?.reference ||
        String(n.request_reference || '').includes(MARKER),
    );
    if (related.length) report('PASS', '8.notifications', `${related.length} related`);
    else report('WARN', '8.notifications', `list ok (${list.length}) but none linked to this request`);
  } else {
    report('FAIL', '8.notifications', `HTTP ${notif.status}`);
  }

  console.log(
    `\nDone  PASS=${totals.PASS}  FAIL=${totals.FAIL}  WARN=${totals.WARN}  request=${id}`,
  );
  process.exit(totals.FAIL ? 1 : 0);
}

main().catch((err) => {
  console.error('FAIL  fatal', err.message);
  process.exit(1);
});
