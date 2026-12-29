// Health check of the endpoints the dashboard uses.
//
//   npm run check:api          # read-only: GET + OPTIONS (+ token refresh)
//   npm run check:api:crud     # also runs create → read → update → delete
//   npm run check:api:technicians  # read-only, plus create → update → delete of
//                                  # one test technician (nothing else is written)
//
// Set VITE_DEV_REFRESH_TOKEN (or VITE_DEV_ACCESS_TOKEN) in the shell env.
// An optional .env.local is still read if present, but is not required.
// OTP, staff login and setup endpoints are always blocked (rate limits; the
// authenticator codes are on the admin's phone). CRUD creates temporary records tagged
// with a CRUD-TEST marker and deletes them afterward. Tokens and record
// contents are never printed.

import { readFileSync } from 'node:fs';

const BASE = process.env.API_BASE_URL ?? 'https://api.alroqi.sa';
const REFRESH_PATH = '/api/auth/token/refresh/';
const CRUD = process.env.CRUD === '1' || process.argv.includes('--crud');
const TECH_CRUD = CRUD || process.argv.includes('--technician-crud');
const MARKER = `T${Date.now().toString().slice(-8)}`;
const BLOCKED = /\/otp\/|\/api\/auth\/admin\/(login|setup)\/|\/setup-link\//;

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
  const mutating = method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE';
  const allowed =
    !BLOCKED.test(path) &&
    (method === 'GET' ||
      method === 'OPTIONS' ||
      (method === 'POST' && path === REFRESH_PATH) ||
      (CRUD && mutating));
  if (!allowed) throw new Error(`Blocked by the read-only guard: ${method} ${path}`);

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
  return { status: res.status, json, data: json?.data };
}

// ── Reporting ─────────────────────────────────────────────────
const totals = { PASS: 0, FAIL: 0, SKIP: 0, WARN: 0 };

function report(result, label, detail = '') {
  totals[result] += 1;
  console.log(`${result}  ${label}${detail ? `  - ${detail}` : ''}`);
}

const problem = (res) =>
  `HTTP ${res.status} ${res.json?.errors?.[0]?.message ?? res.json?.message ?? 'no JSON body'}`;

const rows = (data) => (Array.isArray(data) ? data : data?.results);

async function run(label, check) {
  try {
    await check();
  } catch (err) {
    report('FAIL', label, err.message);
  }
}

function sameValues(actual, expected) {
  return Object.entries(expected).every(([k, v]) => String(actual?.[k] ?? '') === String(v));
}

// ── Session ───────────────────────────────────────────────────
async function accessToken() {
  const refresh = env.VITE_DEV_REFRESH_TOKEN;
  if (refresh) {
    const res = await call(REFRESH_PATH, { method: 'POST', body: { refresh } });
    const data = res.data ?? res.json ?? {};
    const access = data.access ?? data.access_token;
    if (res.status === 200 && access) {
      const next = data.refresh ?? data.refresh_token;
      const note = next && next !== refresh ? 'ROTATED: export the new refresh token in the shell env' : 'not rotated';
      report('PASS', `POST ${REFRESH_PATH}`, `new access token (fields: ${Object.keys(data).join(', ')}); refresh token ${note}`);
      return access;
    }
    report('FAIL', `POST ${REFRESH_PATH}`, problem(res));
  } else {
    report('SKIP', `POST ${REFRESH_PATH}`, 'no VITE_DEV_REFRESH_TOKEN');
  }
  return env.VITE_DEV_ACCESS_TOKEN || null;
}

// ── Checks ────────────────────────────────────────────────────
async function checkRejections() {
  await run('GET /api/auth/me/ without a token', async () => {
    const res = await call('/api/auth/me/');
    report(res.status === 401 ? 'PASS' : 'FAIL', 'GET /api/auth/me/ without a token is rejected', `HTTP ${res.status}`);
  });
  await run(`POST ${REFRESH_PATH} with a bad token`, async () => {
    const res = await call(REFRESH_PATH, { method: 'POST', body: { refresh: 'not-a-token' } });
    report(res.status === 401 ? 'PASS' : 'FAIL', `POST ${REFRESH_PATH} with a bad token is rejected`, `HTTP ${res.status}`);
  });
}

async function checkRecord(token, path) {
  let data = null;
  await run(`GET ${path}`, async () => {
    const res = await call(path, { token });
    if (res.status !== 200 || res.data == null) return report('FAIL', `GET ${path}`, problem(res));
    data = res.data;
    report('PASS', `GET ${path}`);
  });
  return data;
}

/** A list endpoint. `matches` confirms the server really applied a filter. */
async function checkList(token, path, { matches, paginated = false } = {}) {
  let list = null;
  await run(`GET ${path}`, async () => {
    const res = await call(path, { token });
    const found = rows(res.data);
    if (res.status !== 200 || !found) return report('FAIL', `GET ${path}`, problem(res));
    list = found;
    if (paginated && !(res.data.total_pages >= 1 && typeof res.data.count === 'number')) {
      return report('FAIL', `GET ${path}`, 'count / total_pages missing, which the pager needs');
    }
    const count = res.data.count ?? found.length;
    if (matches && found.length === 0) return report('SKIP', `GET ${path}`, 'HTTP 200, but no rows to confirm the filter');
    if (matches && !found.every(matches)) return report('FAIL', `GET ${path}`, 'filter ignored: some rows do not match');
    report('PASS', `GET ${path}`, `${count} record(s)`);
  });
  return list;
}

async function checkDetail(token, base, list) {
  const id = list?.[0]?.id;
  if (!id) return report('SKIP', `GET ${base}{id}/`, 'no record to open');
  await checkRecord(token, `${base}${id}/`);
  return id;
}

async function checkForm(token, path, method, fields) {
  const label = `OPTIONS ${path.replace(/[0-9a-f-]{36}|\/\d+\//g, (m) => (m.startsWith('/') ? '/{id}/' : '{id}'))}`;
  let writable = [];
  let readOnly = [];
  await run(label, async () => {
    const res = await call(path, { method: 'OPTIONS', token });
    if (res.status !== 200) return report('FAIL', label, problem(res));
    const spec = res.data?.actions?.[method];
    if (!spec) return report('SKIP', label, 'endpoint exists, but the server does not describe its fields');

    writable = Object.keys(spec).filter((k) => !spec[k].read_only);
    readOnly = Object.keys(spec).filter((k) => spec[k].read_only);
    const unknown = fields.filter((f) => !writable.includes(f));
    const missing = method === 'POST' ? writable.filter((k) => spec[k].required && !fields.includes(k)) : [];
    if (missing.length) return report('FAIL', label, `form lacks required: ${missing.join(', ')}`);
    if (unknown.length) return report('WARN', label, `form sends fields the server does not accept: ${unknown.join(', ')}`);
    report('PASS', label, `writable: ${writable.join(', ') || '—'}; read_only: ${readOnly.join(', ') || '—'}`);
  });
  return { writable, readOnly };
}

async function checkAction(token, path, label, fields = []) {
  await run(label, async () => {
    const res = await call(path, { method: 'OPTIONS', token });
    if (res.status !== 200) return report('FAIL', label, problem(res));
    const description = res.data?.description ?? '';
    const absent = fields.filter((f) => !description.includes(f));
    if (absent.length) return report('WARN', label, `description does not mention: ${absent.join(', ')}`);
    report('PASS', label, fields.length ? 'description lists the fields the app sends' : 'endpoint exists');
  });
}

/** Confirms `ordering=` is honored; the live API currently ignores it. */
async function checkOrdering(token, path) {
  await run(`ordering on ${path}`, async () => {
    const desc = await call(`${path}${path.includes('?') ? '&' : '?'}ordering=-updated_at`, { token });
    const asc = await call(`${path}${path.includes('?') ? '&' : '?'}ordering=updated_at`, { token });
    const a = rows(desc.data)?.[0]?.id;
    const b = rows(asc.data)?.[0]?.id;
    if (!a || !b) return report('SKIP', `ordering on ${path}`, 'not enough rows');
    if (a === b) {
      return report(
        'WARN',
        `ordering on ${path}`,
        'server ignores ordering=; dashboard sorts the current page by updated_at client-side',
      );
    }
    report('PASS', `ordering on ${path}`, 'server applies ordering=-updated_at');
  });
}

/**
 * Create → GET → PATCH → GET → DELETE. Validates that writable fields round-trip
 * and that known read_only fields are not changed by a PATCH that tries to set them.
 */
async function checkCrud(token, { name, collection, createBody, patchBody, readOnlyProbe, assertCreate, assertPatch, force = false }) {
  if (!CRUD && !force) return;
  console.log(`\nCRUD ${name}`);
  let id = null;

  await run(`POST ${collection}`, async () => {
    const res = await call(collection, { method: 'POST', token, body: createBody });
    if (res.status !== 201 && res.status !== 200) return report('FAIL', `POST ${collection}`, problem(res));
    id = res.data?.id;
    if (!id) return report('FAIL', `POST ${collection}`, 'created record has no id');
    if (assertCreate && !assertCreate(res.data)) {
      return report('FAIL', `POST ${collection}`, 'response fields do not match the create payload');
    }
    report('PASS', `POST ${collection}`, `created id=${id}`);
  });

  if (!id) return;

  try {
    await run(`GET ${collection}${id}/ after create`, async () => {
      const res = await call(`${collection}${id}/`, { token });
      if (res.status !== 200) return report('FAIL', `GET ${collection}{id}/ after create`, problem(res));
      if (assertCreate && !assertCreate(res.data)) {
        return report('FAIL', `GET ${collection}{id}/ after create`, 'stored fields do not match create payload');
      }
      report('PASS', `GET ${collection}${id}/ after create`);
    });

    await run(`PATCH ${collection}${id}/`, async () => {
      const res = await call(`${collection}${id}/`, { method: 'PATCH', token, body: patchBody });
      if (res.status !== 200) return report('FAIL', `PATCH ${collection}{id}/`, problem(res));
      if (assertPatch && !assertPatch(res.data)) {
        return report('FAIL', `PATCH ${collection}{id}/`, 'response fields do not match the patch payload');
      }
      report('PASS', `PATCH ${collection}${id}/`, 'writable fields updated');
    });

    await run(`GET ${collection}${id}/ after patch`, async () => {
      const res = await call(`${collection}${id}/`, { token });
      if (res.status !== 200) return report('FAIL', `GET ${collection}{id}/ after patch`, problem(res));
      if (assertPatch && !assertPatch(res.data)) {
        return report('FAIL', `GET ${collection}{id}/ after patch`, 'stored fields do not match patch payload');
      }
      report('PASS', `GET ${collection}${id}/ after patch`, 'persisted');
    });

    if (readOnlyProbe) {
      await run(`PATCH ${collection}${id}/ ignores read_only`, async () => {
        const before = await call(`${collection}${id}/`, { token });
        const res = await call(`${collection}${id}/`, { method: 'PATCH', token, body: readOnlyProbe });
        if (res.status !== 200) return report('FAIL', `PATCH read_only on ${name}`, problem(res));
        const after = res.data ?? (await call(`${collection}${id}/`, { token })).data;
        const changed = Object.keys(readOnlyProbe).filter(
          (k) => String(after?.[k] ?? '') === String(readOnlyProbe[k]) && String(before.data?.[k] ?? '') !== String(readOnlyProbe[k]),
        );
        if (changed.length) {
          return report('FAIL', `PATCH read_only on ${name}`, `server accepted read_only writes: ${changed.join(', ')}`);
        }
        report('PASS', `PATCH read_only on ${name}`, `ignored: ${Object.keys(readOnlyProbe).join(', ')}`);
      });
    }
  } finally {
    await run(`DELETE ${collection}${id}/`, async () => {
      const res = await call(`${collection}${id}/`, { method: 'DELETE', token });
      if (res.status !== 204 && res.status !== 200) return report('FAIL', `DELETE ${collection}{id}/`, problem(res));
      report('PASS', `DELETE ${collection}${id}/`);
    });
    await run(`GET ${collection}${id}/ after delete`, async () => {
      const res = await call(`${collection}${id}/`, { token });
      report(res.status === 404 ? 'PASS' : 'WARN', `GET ${collection}{id}/ after delete`, `HTTP ${res.status}`);
    });
  }
}

/** The home page's stats: every section the page and the sidebar badges read. */
async function checkDashboard(token) {
  const path = '/api/admin/dashboard/';
  const data = await checkRecord(token, path);
  if (!data) return;
  const sections = ['generated_at', 'todo', 'requests', 'money', 'units', 'customers', 'technicians'];
  const missing = sections.filter((key) => !(key in data));
  report(missing.length ? 'FAIL' : 'PASS', `${path} sections`, missing.length ? `missing: ${missing.join(', ')}` : '');
  const todo = ['to_review', 'to_quote', 'to_schedule', 'needs_technician', 'claims_to_verify', 'urgent_open'];
  const noCount = todo.filter((key) => typeof data.todo?.[key] !== 'number');
  report(noCount.length ? 'FAIL' : 'PASS', `${path} todo counts`, noCount.length ? `not numbers: ${noCount.join(', ')}` : '');
  const monthly = data.requests?.monthly?.length;
  const daily = data.requests?.daily?.length;
  report(monthly === 6 && daily === 7 ? 'PASS' : 'FAIL', `${path} series`, `monthly ${monthly ?? 'missing'}, daily ${daily ?? 'missing'}`);
}

async function main() {
  const mode = CRUD ? 'CRUD enabled' : TECH_CRUD ? 'read-only + technician CRUD' : 'read-only';
  console.log(`Checking ${BASE} (${mode})\n`);
  await checkRejections();

  const token = await accessToken();
  const me = token ? await checkRecord(token, '/api/auth/me/') : null;
  if (!me) {
    console.log('\nNo valid session. Export a fresh VITE_DEV_REFRESH_TOKEN (or VITE_DEV_ACCESS_TOKEN) and run again.');
    process.exitCode = 1;
    return;
  }
  if (!me.is_staff) report('WARN', 'account', 'not staff: admin endpoints will be refused');

  console.log('\nDashboard');
  await checkDashboard(token);

  console.log('\nUsers');
  const users = '/api/auth/admin/users/';
  const userList = await checkList(token, `${users}?page=1`, { paginated: true });
  await checkList(token, `${users}?page=1&is_staff=true`, { matches: (u) => u.is_staff === true });
  await checkList(token, `${users}?page=1&verified=pending`, { matches: (u) => u.is_verified !== true });
  await checkList(token, `${users}?page=1&search=zzzz-no-match`);
  const userId = await checkDetail(token, users, userList);
  await checkForm(token, users, 'POST', ['name', 'phone', 'is_staff']);
  if (userId) await checkForm(token, `${users}${userId}/`, 'PUT', ['name', 'is_active', 'notifications_enabled']);
  await checkOrdering(token, `${users}?page=1`);
  // User create costs a real phone identity; skip mutating user CRUD.

  console.log('\nProjects, buildings, units');
  const projectFields = [
    'name_en', 'name_ar', 'description_en', 'description_ar', 'city_en', 'city_ar', 'district_en', 'district_ar', 'is_active',
  ];
  const buildingFields = ['project', 'number', 'name_en', 'name_ar', 'floors', 'latitude', 'longitude'];
  const unitFields = ['building', 'number', 'floor', 'unit_type', 'area', 'bedrooms', 'bathrooms', 'price', 'status'];

  const projects = await checkList(token, '/api/projects/?page=1', { paginated: true });
  const projectId = await checkDetail(token, '/api/projects/', projects);
  await checkForm(token, '/api/projects/', 'POST', projectFields);
  if (projectId) await checkForm(token, `/api/projects/${projectId}/`, 'PUT', projectFields);
  await checkOrdering(token, '/api/projects/?page=1');

  const buildings = await checkList(token, '/api/buildings/?page=1', { paginated: true });
  const withProject = buildings?.find((b) => b.project);
  if (withProject) {
    await checkList(token, `/api/buildings/?page=1&project=${withProject.project}`, {
      matches: (b) => b.project === withProject.project,
    });
  }
  const buildingId = await checkDetail(token, '/api/buildings/', buildings);
  await checkForm(token, '/api/buildings/', 'POST', buildingFields);
  if (buildingId) await checkForm(token, `/api/buildings/${buildingId}/`, 'PUT', buildingFields);
  await checkOrdering(token, '/api/buildings/?page=1');

  const units = await checkList(token, '/api/units/?page=1', { paginated: true });
  const withBuilding = units?.find((u) => u.building);
  if (withBuilding) {
    await checkList(token, `/api/units/?page=1&building=${withBuilding.building}`, {
      matches: (u) => u.building === withBuilding.building,
    });
  }
  if (withProject) await checkList(token, `/api/units/?page=1&project=${withProject.project}`);
  const unitId = await checkDetail(token, '/api/units/', units);
  await checkForm(token, '/api/units/', 'POST', unitFields);
  if (unitId) {
    await checkForm(token, `/api/units/${unitId}/`, 'PUT', unitFields);
    for (const action of ['verify-ownership', 'reject-ownership']) {
      await checkAction(token, `/api/units/${unitId}/${action}/`, `OPTIONS /api/units/{id}/${action}/`);
    }
  }
  await checkList(token, '/api/units/?page=1&ownership=pending', {
    matches: (u) => Boolean(u.owner) && !u.owner_verified_at,
  });
  await checkOrdering(token, '/api/units/?page=1');

  // ── Mutating CRUD (opt-in) ──────────────────────────────────
  if (CRUD) {
    await checkCrud(token, {
      name: 'project',
      collection: '/api/projects/',
      createBody: {
        name_en: `CRUD ${MARKER}`,
        name_ar: `اختبار ${MARKER}`,
        description_en: 'crud test',
        description_ar: 'اختبار',
        city_en: 'Riyadh',
        city_ar: 'الرياض',
        is_active: true,
      },
      patchBody: { name_en: `CRUD ${MARKER} edited`, city_en: 'Jeddah', is_active: false },
      readOnlyProbe: { created_at: '2000-01-01T00:00:00Z', updated_at: '2000-01-01T00:00:00Z' },
      assertCreate: (d) => sameValues(d, { name_en: `CRUD ${MARKER}`, city_en: 'Riyadh', is_active: true }),
      assertPatch: (d) => sameValues(d, { name_en: `CRUD ${MARKER} edited`, city_en: 'Jeddah', is_active: false }),
    });

    const parentProject = projectId || withProject?.project;
    if (parentProject) {
      await checkCrud(token, {
        name: 'building',
        collection: '/api/buildings/',
        createBody: {
          project: parentProject,
          number: MARKER,
          name_en: `B ${MARKER}`,
          name_ar: `عمارة ${MARKER}`,
          floors: 3,
          latitude: 24.713552,
          longitude: 46.675296,
        },
        patchBody: { name_en: `B ${MARKER} edited`, floors: 5, latitude: 24.7136, longitude: 46.6753 },
        readOnlyProbe: { created_at: '2000-01-01T00:00:00Z' },
        assertCreate: (d) => sameValues(d, { project: parentProject, number: MARKER, floors: 3, latitude: '24.713552', longitude: '46.675296' }),
        assertPatch: (d) => sameValues(d, { name_en: `B ${MARKER} edited`, floors: 5, latitude: '24.713600', longitude: '46.675300' }),
      });
    } else {
      report('SKIP', 'CRUD building', 'no project id available');
    }

    const parentBuilding = buildingId || withBuilding?.building;
    if (parentBuilding) {
      await checkCrud(token, {
        name: 'unit',
        collection: '/api/units/',
        createBody: {
          building: parentBuilding,
          number: MARKER,
          floor: 9,
          unit_type: 'apartment',
          area: '12.50',
          bedrooms: 1,
          bathrooms: 1,
          price: '1000.00',
          status: 'available',
        },
        patchBody: { floor: 7, area: '15.00', bedrooms: 2, price: '2222.00', status: 'reserved' },
        readOnlyProbe: {
          latitude: 1.23,
          longitude: 4.56,
          owner_verified_at: '2000-01-01T00:00:00Z',
          created_at: '2000-01-01T00:00:00Z',
        },
        assertCreate: (d) =>
          sameValues(d, {
            building: parentBuilding,
            number: MARKER,
            floor: 9,
            area: '12.50',
            status: 'available',
          }),
        assertPatch: (d) =>
          sameValues(d, { floor: 7, area: '15.00', bedrooms: 2, price: '2222.00', status: 'reserved' }),
      });
    } else {
      report('SKIP', 'CRUD unit', 'no building id available');
    }
  }

  console.log('\nMaintenance');
  const requests = '/api/maintenance/admin/requests/';
  const requestList = await checkList(token, `${requests}?page=1&page_size=20`, { paginated: true });
  const sample = requestList?.[0];
  if (sample) {
    await checkList(token, `${requests}?status=${sample.status}&page_size=5`, {
      matches: (r) => r.status === sample.status,
    });
    await checkList(token, `${requests}?priority=${sample.priority}&page_size=5`, {
      matches: (r) => r.priority === sample.priority,
    });
  }
  await checkList(token, `${requests}?search=zzzz-no-match`);
  const requestId = await checkDetail(token, requests, requestList);
  if (requestId) {
    await checkAction(token, `${requests}${requestId}/quote/`, `OPTIONS ${requests}{id}/quote/`, [
      'quoted_price',
      'quote_notes',
      'staff_notes',
    ]);
    await checkAction(token, `${requests}${requestId}/status/`, `OPTIONS ${requests}{id}/status/`, ['status']);
    await checkAction(token, `${requests}${requestId}/assign/`, `OPTIONS ${requests}{id}/assign/`, ['technician']);
  }
  if (sample) {
    const expected = ['quotes', 'can_cancel', 'technician', 'assignments'];
    const absent = expected.filter((f) => !(f in sample));
    report(absent.length ? 'FAIL' : 'PASS', 'request fields', absent.length ? `missing: ${absent.join(', ')}` : expected.join(', '));
  }
  await checkList(token, `${requests}?technician=none&page_size=5`, { matches: (r) => r.technician == null });
  await checkOrdering(token, `${requests}?page=1&page_size=20`);

  console.log('\nTechnicians');
  const technicians = '/api/admin/technicians/';
  const technicianFields = ['name_en', 'name_ar', 'phone', 'national_id', 'categories', 'is_active'];
  const techList = await checkList(token, `${technicians}?page=1`, { paginated: true });
  await checkList(token, `${technicians}?page=1&is_active=true`, { matches: (t) => t.is_active === true });
  await checkList(token, `${technicians}?page=1&search=zzzz-no-match`);
  const techCategory = techList?.find((t) => t.categories?.length)?.categories[0];
  if (techCategory) {
    await checkList(token, `${technicians}?page=1&category=${techCategory}`, {
      matches: (t) => t.categories.includes(techCategory),
    });
  }
  const techId = await checkDetail(token, technicians, techList);
  await checkForm(token, technicians, 'POST', technicianFields);
  if (techId) {
    await checkForm(token, `${technicians}${techId}/`, 'PUT', technicianFields);
    await checkList(token, `${requests}?technician=${techId}&page_size=5`, { matches: (r) => r.technician?.id === techId });
  }

  if (TECH_CRUD) {
    const cats = rows((await call('/api/maintenance/admin/categories/', { token })).data) ?? [];
    const categoryIds = cats.slice(0, 1).map((c) => c.id);
    await checkCrud(token, {
      force: true,
      name: 'technician',
      collection: technicians,
      createBody: {
        name_en: `CRUD ${MARKER}`,
        name_ar: `اختبار ${MARKER}`,
        national_id: MARKER,
        categories: categoryIds,
        is_active: true,
      },
      patchBody: { name_en: `CRUD ${MARKER} edited`, national_id: null, categories: [], is_active: false },
      readOnlyProbe: { open_requests_count: 99, created_at: '2000-01-01T00:00:00Z' },
      assertCreate: (d) =>
        sameValues(d, { name_en: `CRUD ${MARKER}`, national_id: MARKER, is_active: true }) &&
        String(d.categories) === String(categoryIds),
      assertPatch: (d) =>
        sameValues(d, { name_en: `CRUD ${MARKER} edited`, is_active: false }) &&
        d.national_id == null && d.categories?.length === 0,
    });
  }

  const categoryFields = ['slug', 'name_en', 'name_ar', 'sort_order', 'is_active'];
  for (const [title, base] of [
    ['Maintenance categories', '/api/maintenance/admin/categories/'],
    ['FAQ categories', '/api/faq/admin/categories/'],
  ]) {
    console.log(`\n${title}`);
    const list = await checkList(token, `${base}?page=1`);
    const id = await checkDetail(token, base, list);
    await checkForm(token, base, 'POST', categoryFields);
    if (id) await checkForm(token, `${base}${id}/`, 'PUT', categoryFields);
    await checkOrdering(token, `${base}?page=1`);

    if (CRUD) {
      const slug = `crud-${MARKER}`.toLowerCase();
      await checkCrud(token, {
        name: title,
        collection: base,
        createBody: {
          slug,
          name_en: `CRUD ${MARKER}`,
          name_ar: `اختبار ${MARKER}`,
          sort_order: 99,
          is_active: true,
        },
        patchBody: { name_en: `CRUD ${MARKER} edited`, sort_order: 1, is_active: false },
        readOnlyProbe: { created_at: '2000-01-01T00:00:00Z' },
        assertCreate: (d) => sameValues(d, { slug, name_en: `CRUD ${MARKER}`, sort_order: 99 }),
        assertPatch: (d) => sameValues(d, { name_en: `CRUD ${MARKER} edited`, sort_order: 1, is_active: false }),
      });
    }
  }

  console.log('\nFAQ questions');
  const questions = '/api/faq/admin/questions/';
  const questionFields = ['category', 'question_ar', 'question_en', 'answer_ar', 'answer_en', 'sort_order', 'is_active'];
  const questionList = await checkList(token, `${questions}?page=1`);
  const category = questionList?.find((q) => q.category)?.category;
  if (category) {
    await checkList(token, `${questions}?page=1&category=${category}`, { matches: (q) => q.category === category });
  }
  const questionId = await checkDetail(token, questions, questionList);
  await checkForm(token, questions, 'POST', questionFields);
  if (questionId) await checkForm(token, `${questions}${questionId}/`, 'PUT', questionFields);
  await checkOrdering(token, `${questions}?page=1`);

  if (CRUD && category) {
    await checkCrud(token, {
      name: 'FAQ question',
      collection: questions,
      createBody: {
        category,
        question_en: `CRUD Q ${MARKER}`,
        question_ar: `سؤال ${MARKER}`,
        answer_en: `CRUD A ${MARKER}`,
        answer_ar: `جواب ${MARKER}`,
        sort_order: 99,
        is_active: true,
      },
      patchBody: { question_en: `CRUD Q ${MARKER} edited`, is_active: false, sort_order: 1 },
      readOnlyProbe: { created_at: '2000-01-01T00:00:00Z' },
      assertCreate: (d) => sameValues(d, { category, question_en: `CRUD Q ${MARKER}`, is_active: true }),
      assertPatch: (d) => sameValues(d, { question_en: `CRUD Q ${MARKER} edited`, is_active: false, sort_order: 1 }),
    });
  } else if (CRUD) {
    report('SKIP', 'CRUD FAQ question', 'no category id available');
  }

  console.log('\nSettings');
  await checkRecord(token, '/api/admin/app-info/');
  await checkForm(token, '/api/admin/app-info/', 'PUT', ['app_name', 'version', 'build', 'calling_version', 'copyright']);
  await checkRecord(token, '/api/admin/support-contact/');
  await checkForm(token, '/api/admin/support-contact/', 'PUT', ['email', 'phone', 'whatsapp']);
  await checkRecord(token, '/api/admin/social-links/');
  await checkForm(token, '/api/admin/social-links/', 'PUT', ['instagram', 'twitter', 'facebook', 'tiktok', 'website']);

  console.log('\nLegal pages');
  const legal = '/api/admin/legal-pages/';
  const legalFields = ['page_type', 'title', 'title_ar', 'content', 'content_ar'];
  const legalList = await checkList(token, legal);
  const legalId = await checkDetail(token, legal, legalList);
  await checkForm(token, legal, 'POST', legalFields);
  if (legalId) await checkForm(token, `${legal}${legalId}/`, 'PUT', legalFields.filter((f) => f !== 'page_type'));

  console.log('\nOnboarding slides');
  const slides = '/api/admin/onboarding/';
  const slideFields = ['order', 'title', 'title_ar', 'subtitle', 'subtitle_ar', 'image', 'is_active'];
  const slideList = await checkList(token, slides);
  const slideId = await checkDetail(token, slides, slideList);
  await checkForm(token, slides, 'POST', slideFields);
  if (slideId) await checkForm(token, `${slides}${slideId}/`, 'PUT', slideFields);
  if (CRUD) report('SKIP', 'CRUD settings', 'skipped: would mutate live app settings');

  console.log(`\n${totals.PASS} passed, ${totals.FAIL} failed, ${totals.WARN} warnings, ${totals.SKIP} skipped`);
  if (totals.FAIL) process.exitCode = 1;
}

await main();
