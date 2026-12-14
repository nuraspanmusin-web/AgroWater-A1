import { delay, http, HttpResponse } from 'msw';
import { CROP_TYPES, IRRIGATION_METHODS, REGION_IDS, REGIONS, SOIL_TYPES, type Field, type RegionId } from '@/domain/hydrology';
import { createId } from '@/shared/lib';
import { generateSeries } from './climate';
import { mockConfig } from './config';
import { db } from './db';
import type { FieldInput, IrrigationTask, Scenario, TaskInput, User } from '@/shared/api/contracts';

/**
 * Mock REST API (MSW request handlers).
 * The very same handlers serve the browser (Service Worker), unit/integration tests
 * and sandboxed demos (in-memory transport) — one source of truth for the API contract.
 */
const api = (path: string) => `*/api${path}`;

const error = (status: number, code: string, message: string) => HttpResponse.json({ code, message }, { status });

async function simulateNetwork(chaos = true) {
  await delay(mockConfig.latencyMs);
  if (chaos && Math.random() < mockConfig.errorRate) {
    return error(503, 'SERVICE_UNAVAILABLE', 'Сервер временно недоступен (имитация сбоя)');
  }
  return null;
}

const issueToken = (userId: string) => btoa(`${userId}:${Date.now()}`);

function authenticate(request: Request): User | null {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const [userId] = atob(header.slice(7)).split(':');
    const user = db.tables.users.find((u) => u.id === userId);
    if (!user) return null;
    const { password: _password, ...publicUser } = user;
    return publicUser;
  } catch {
    return null;
  }
}

const unauthorized = () => error(401, 'UNAUTHORIZED', 'Сессия истекла, войдите снова');
const forbidden = () => error(403, 'FORBIDDEN', 'Недостаточно прав для операции');

function validateField(input: Partial<FieldInput>): string | null {
  if (input.name !== undefined && input.name.trim().length < 2) return 'Название поля — минимум 2 символа';
  if (input.area !== undefined && !(input.area > 0 && input.area <= 10_000)) return 'Площадь должна быть в диапазоне 0–10 000 га';
  if (input.soilMoisture !== undefined && !(input.soilMoisture > 0 && input.soilMoisture < 0.6)) return 'Влажность почвы должна быть 0–0,6 м³/м³';
  if (input.crop !== undefined && !CROP_TYPES.includes(input.crop)) return 'Неизвестная культура';
  if (input.soil !== undefined && !SOIL_TYPES.includes(input.soil)) return 'Неизвестный тип почвы';
  if (input.irrigation !== undefined && !IRRIGATION_METHODS.includes(input.irrigation)) return 'Неизвестный способ полива';
  if (input.region !== undefined && !REGION_IDS.includes(input.region)) return 'Неизвестный регион';
  if (input.name !== undefined && db.tables.fields.some((f) => f.name.toLowerCase() === input.name!.trim().toLowerCase() && f.id !== (input as Field).id)) {
    return 'Поле с таким названием уже существует';
  }
  return null;
}

export const handlers = [
  // ---------- auth ----------
  http.post(api('/auth/login'), async ({ request }) => {
    await delay(mockConfig.latencyMs);
    const { email, password } = (await request.json()) as { email: string; password: string };
    const user = db.tables.users.find((u) => u.email === email?.trim().toLowerCase());
    if (!user || user.password !== password) return error(401, 'INVALID_CREDENTIALS', 'Неверный email или пароль');
    const { password: _p, ...publicUser } = user;
    return HttpResponse.json({ token: issueToken(user.id), user: publicUser });
  }),

  http.get(api('/auth/me'), async ({ request }) => {
    await delay(Math.min(200, mockConfig.latencyMs));
    const user = authenticate(request);
    return user ? HttpResponse.json(user) : unauthorized();
  }),

  http.patch(api('/users/me'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    const patch = (await request.json()) as Partial<Pick<User, 'name' | 'position' | 'organization' | 'phone'>>;
    if (patch.name !== undefined && patch.name.trim().length < 2) return error(422, 'VALIDATION', 'Имя — минимум 2 символа');
    const record = db.tables.users.find((u) => u.id === user.id)!;
    Object.assign(record, patch);
    db.commit();
    const { password: _p, ...publicUser } = record;
    return HttpResponse.json(publicUser);
  }),

  // ---------- fields ----------
  http.get(api('/fields'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    if (!authenticate(request)) return unauthorized();
    return HttpResponse.json(db.tables.fields);
  }),

  http.post(api('/fields'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    if (user.role === 'viewer') return forbidden();
    const input = (await request.json()) as FieldInput;
    const problem = validateField(input);
    if (problem) return error(422, 'VALIDATION', problem);
    const ts = new Date().toISOString();
    const field: Field = { ...input, name: input.name.trim(), id: createId('fld'), createdAt: ts, updatedAt: ts };
    db.tables.fields.push(field);
    db.commit();
    return HttpResponse.json(field, { status: 201 });
  }),

  http.patch(api('/fields/:id'), async ({ request, params }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    if (user.role === 'viewer') return forbidden();
    const field = db.tables.fields.find((f) => f.id === params.id);
    if (!field) return error(404, 'NOT_FOUND', 'Поле не найдено');
    const patch = (await request.json()) as Partial<FieldInput>;
    const problem = validateField({ ...patch, id: field.id } as Partial<FieldInput>);
    if (problem) return error(422, 'VALIDATION', problem);
    Object.assign(field, patch, { updatedAt: new Date().toISOString() });
    db.commit();
    return HttpResponse.json(field);
  }),

  http.delete(api('/fields/:id'), async ({ request, params }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    if (user.role !== 'admin') return forbidden();
    const before = db.tables.fields.length;
    db.tables.fields = db.tables.fields.filter((f) => f.id !== params.id);
    if (db.tables.fields.length === before) return error(404, 'NOT_FOUND', 'Поле не найдено');
    db.tables.tasks = db.tables.tasks.filter((t) => t.fieldId !== params.id); // cascade
    db.commit();
    return new HttpResponse(null, { status: 204 });
  }),

  // ---------- tasks ----------
  http.get(api('/tasks'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    if (!authenticate(request)) return unauthorized();
    return HttpResponse.json(db.tables.tasks);
  }),

  http.post(api('/tasks'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    if (user.role === 'viewer') return forbidden();
    const input = (await request.json()) as TaskInput;
    if (!input.title || input.title.trim().length < 3) return error(422, 'VALIDATION', 'Название задачи — минимум 3 символа');
    if (!db.tables.fields.some((f) => f.id === input.fieldId)) return error(422, 'VALIDATION', 'Поле не найдено');
    const ts = new Date().toISOString();
    const task: IrrigationTask = { ...input, title: input.title.trim(), id: createId('tsk'), createdAt: ts, updatedAt: ts };
    db.tables.tasks.push(task);
    db.commit();
    return HttpResponse.json(task, { status: 201 });
  }),

  http.patch(api('/tasks/:id'), async ({ request, params }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    if (user.role === 'viewer') return forbidden();
    const task = db.tables.tasks.find((t) => t.id === params.id);
    if (!task) return error(404, 'NOT_FOUND', 'Задача не найдена');
    Object.assign(task, (await request.json()) as Partial<TaskInput>, { updatedAt: new Date().toISOString() });
    db.commit();
    return HttpResponse.json(task);
  }),

  http.delete(api('/tasks/:id'), async ({ request, params }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    if (user.role === 'viewer') return forbidden();
    db.tables.tasks = db.tables.tasks.filter((t) => t.id !== params.id);
    db.commit();
    return new HttpResponse(null, { status: 204 });
  }),

  // ---------- weather ----------
  http.get(api('/weather'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    if (!authenticate(request)) return unauthorized();
    const url = new URL(request.url);
    const region = url.searchParams.get('region') as RegionId;
    const date = url.searchParams.get('date') ?? new Date().toISOString().slice(0, 10);
    const past = Math.min(60, Number(url.searchParams.get('past') ?? 30));
    const future = Math.min(30, Number(url.searchParams.get('future') ?? 14));
    if (!REGION_IDS.includes(region)) return error(400, 'BAD_REQUEST', 'Неизвестный регион');
    return HttpResponse.json({ region, latitude: REGIONS[region].latitude, date, days: generateSeries(region, date, past, future) });
  }),

  // ---------- allocation scenarios ----------
  http.get(api('/scenarios'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    if (!authenticate(request)) return unauthorized();
    return HttpResponse.json([...db.tables.scenarios].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }),

  http.post(api('/scenarios'), async ({ request }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    const user = authenticate(request);
    if (!user) return unauthorized();
    const input = (await request.json()) as Omit<Scenario, 'id' | 'createdAt' | 'author'>;
    const scenario: Scenario = { ...input, id: createId('scn'), createdAt: new Date().toISOString(), author: user.name };
    db.tables.scenarios.push(scenario);
    db.commit();
    return HttpResponse.json(scenario, { status: 201 });
  }),

  http.delete(api('/scenarios/:id'), async ({ request, params }) => {
    const failed = await simulateNetwork();
    if (failed) return failed;
    if (!authenticate(request)) return unauthorized();
    db.tables.scenarios = db.tables.scenarios.filter((s) => s.id !== params.id);
    db.commit();
    return new HttpResponse(null, { status: 204 });
  }),
];
