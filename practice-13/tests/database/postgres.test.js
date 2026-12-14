import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createPool } from '../../src/db.js';
import { createPostgresStore } from '../../src/store.js';
import { request, startServer } from '../support/http.js';

test('CRUD работает на отдельной учебной базе PostgreSQL', async () => {
  const connectionString = process.env.DATABASE_URL?.trim();
  assert.ok(connectionString, 'Для test:db требуется локальный DATABASE_URL.');

  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  try {
    assert.equal(await store.ping(), true);
    await store.reset();
    assert.equal((await store.listTasks()).length, 12);

    const created = await store.createTask({
      title: 'Проверка качества',
      priority: 'high',
      categoryId: 2,
    });
    assert.ok(created.id > 34);
    assert.deepEqual(await store.getTask(created.id), created);

    const updated = await store.updateTask(created.id, { completed: true });
    assert.equal(updated.completed, true);
    assert.equal(await store.deleteTask(created.id), true);
    assert.equal(await store.getTask(created.id), null);
  } finally {
    try {
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});

test('HTTP POST/PATCH/DELETE фактически меняют таблицу tasks в PostgreSQL', async () => {
  const connectionString = process.env.DATABASE_URL?.trim();
  assert.ok(connectionString, 'Для test:db требуется локальный DATABASE_URL.');

  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  const running = await startServer(createApp({ store }));
  const json = (method, value) => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
  const count = async () =>
    Number((await pool.query('SELECT count(*) FROM public.tasks')).rows[0].count);

  try {
    await store.reset();
    assert.equal(await count(), 12);

    // 1. Реальный HTTP-запрос -> строка действительно появилась в таблице.
    const created = await request(
      running.origin,
      '/api/tasks',
      json('POST', { title: 'Интеграционная проверка', priority: 'high', categoryId: 2 }),
    );
    assert.equal(created.response.status, 201);
    const { id } = created.body.data;
    const row = (
      await pool.query('SELECT title, priority, category_id FROM public.tasks WHERE id=$1', [id])
    ).rows[0];
    assert.deepEqual(row, { title: 'Интеграционная проверка', priority: 'high', category_id: 2 });
    assert.equal(await count(), 13);

    // 2. PATCH меняет значение в БД.
    const patched = await request(
      running.origin,
      `/api/tasks/${id}`,
      json('PATCH', { completed: true }),
    );
    assert.equal(patched.response.status, 200);
    assert.equal(
      (await pool.query('SELECT completed FROM public.tasks WHERE id=$1', [id])).rows[0].completed,
      true,
    );

    // 3. Невалидная категория отклоняется, таблица не меняется.
    const rejected = await request(
      running.origin,
      '/api/tasks',
      json('POST', { title: 'Не должна сохраниться', priority: 'low', categoryId: 999 }),
    );
    assert.equal(rejected.response.status, 400);
    assert.equal(await count(), 13);

    // 4. DELETE удаляет строку из БД.
    const deleted = await request(running.origin, `/api/tasks/${id}`, { method: 'DELETE' });
    assert.equal(deleted.response.status, 204);
    assert.equal(await count(), 12);
  } finally {
    await running.close();
    try {
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});
