import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';

// Исходный набор (копия sql/02_seed.sql). SQL-файл при каждом запросе не читается.
const seedCategories = [
  { id: 1, name: 'Учёба' },
  { id: 2, name: 'Проект' },
  { id: 3, name: 'Организация' },
];
const seedTasks = [
  { id: 1, title: 'Изучить функции', completed: true, priority: 'medium', categoryId: 1 },
  { id: 4, title: 'Подготовить модель задач', completed: false, priority: 'high', categoryId: 2 },
  { id: 7, title: 'Проверить методы массивов', completed: false, priority: 'low', categoryId: 1 },
  { id: 10, title: 'Оформить README', completed: true, priority: 'medium', categoryId: 3 },
  { id: 13, title: 'Разобрать Promise', completed: false, priority: 'high', categoryId: 1 },
  { id: 16, title: 'Проверить учебный API', completed: true, priority: 'high', categoryId: 2 },
  { id: 19, title: 'Описать контракт запросов', completed: false, priority: 'medium', categoryId: 3 },
  { id: 22, title: 'Подготовить демонстрацию', completed: false, priority: 'low', categoryId: 2 },
  { id: 25, title: 'Исправить обработку ошибок', completed: true, priority: 'high', categoryId: 2 },
  { id: 28, title: 'Добавить фильтры API', completed: false, priority: 'medium', categoryId: 2 },
  { id: 31, title: 'Сверить отчёт', completed: true, priority: 'low', categoryId: 3 },
  { id: 34, title: 'Провести рефакторинг клиента', completed: false, priority: 'high', categoryId: 2 },
];

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

export function createPostgresStore(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

  return {
    async ping() {
      const result = await pool.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    async listCategories() {
      const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
      return result.rows;
    },

    async listTasks(filters = noFilters) {
      const query = buildListTasksQuery(filters);
      const result = await pool.query(query);
      return result.rows;
    },

    async getTask(id) {
      // id передаётся параметром $1, а не вставляется в текст SQL.
      const result = await pool.query(
        `SELECT ${taskColumns} FROM public.tasks WHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null; // отсутствие строки — не ошибка базы
    },

    async createTask(value) {
      // completed в INSERT не передаётся: значение false задаёт DEFAULT, а id — identity.
      // id нельзя вычислять как count(*) + 1 или max(id) + 1: параллельные запросы конфликтуют.
      const result = await pool.query(
        `INSERT INTO public.tasks (title, priority, category_id)
         VALUES ($1, $2, $3)
         RETURNING ${taskColumns}`,
        [value.title, value.priority, value.categoryId],
      );
      return result.rows[0];
    },

    async updateTask(id, changes) {
      const result = await pool.query(buildUpdateTaskQuery(id, changes));
      // Пустой RETURNING: запись удалена между проверкой middleware и UPDATE.
      return result.rows[0] ?? null;
    },

    async deleteTask(id) {
      const result = await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);
      return result.rowCount === 1;
    },

    async reset() {
      // Все команды транзакции выполняются на ОДНОМ client: pool.query мог бы
      // отправить BEGIN и следующие команды в разные соединения.
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM public.tasks'); // сначала задачи, затем категории (FK)
        await client.query('DELETE FROM public.categories');
        await client.query(
          `INSERT INTO public.categories (id, name)
           SELECT * FROM unnest($1::integer[], $2::text[])`,
          [seedCategories.map(item => item.id), seedCategories.map(item => item.name)],
        );
        await client.query(
          `INSERT INTO public.tasks (id, title, completed, priority, category_id)
           SELECT * FROM unnest($1::integer[], $2::text[], $3::boolean[], $4::text[], $5::integer[])`,
          [
            seedTasks.map(item => item.id),
            seedTasks.map(item => item.title),
            seedTasks.map(item => item.completed),
            seedTasks.map(item => item.priority),
            seedTasks.map(item => item.categoryId),
          ],
        );
        // Явные id не продвигают identity: sequence синхронизируются с максимальным id.
        await client.query(
          "SELECT setval(pg_get_serial_sequence('public.categories', 'id'), (SELECT max(id) FROM public.categories), true)",
        );
        await client.query(
          "SELECT setval(pg_get_serial_sequence('public.tasks', 'id'), (SELECT max(id) FROM public.tasks), true)",
        );
        await client.query('COMMIT');
        return { reset: true, total: seedTasks.length };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error; // ошибка не скрывается: вызывающий код отвечает 500/503
      } finally {
        client.release(); // соединение возвращается в пул в любом случае
      }
    },
  };
}
