import { createPool } from '../src/db.js';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error('Не задан DATABASE_URL.');
}

const pool = createPool(connectionString);

// Транзакция: создать категорию и задачу в ней. Одним client — иначе BEGIN и COMMIT
// могли бы попасть в разные подключения pool.
async function createCategoryWithTask(categoryName, task) {
  const client = await pool.connect();
  try {
    console.log('BEGIN');
    await client.query('BEGIN');
    const category = await client.query(
      'INSERT INTO public.categories (name) VALUES ($1) RETURNING id',
      [categoryName],
    );
    console.log(`  INSERT categories -> id=${category.rows[0].id}`);
    await client.query(
      'INSERT INTO public.tasks (title, priority, category_id) VALUES ($1, $2, $3)',
      [task.title, task.priority, category.rows[0].id],
    );
    console.log('  INSERT tasks -> успешно');
    await client.query('COMMIT');
    console.log('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.log(`  ОШИБКА: ${error.message} (SQLSTATE ${error.code})`);
    console.log('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function categoryCount(name) {
  const { rows } = await pool.query(
    'SELECT count(*)::int AS n FROM public.categories WHERE name = $1',
    [name],
  );
  return rows[0].n;
}

try {
  console.log('--- Успешная транзакция ---');
  await createCategoryWithTask('JS транзакция OK', { title: 'Задача OK', priority: 'high' });
  console.log('категорий "JS транзакция OK":', await categoryCount('JS транзакция OK'));

  console.log('--- Транзакция с ошибкой во второй части ---');
  await createCategoryWithTask('JS транзакция FAIL', { title: 'Плохая', priority: 'urgent' }).catch(
    () => {},
  );
  console.log('категорий "JS транзакция FAIL":', await categoryCount('JS транзакция FAIL'));
} finally {
  await pool.query("DELETE FROM public.tasks WHERE title = 'Задача OK'");
  await pool.query("DELETE FROM public.categories WHERE name = 'JS транзакция OK'");
  await pool.end();
}
