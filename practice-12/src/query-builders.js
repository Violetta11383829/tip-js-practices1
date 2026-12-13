export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// Возвращает { text, values }. В text попадают только фиксированные SQL-фрагменты,
// а значения фильтров передаются отдельно через $1, $2, ... Номер параметра
// определяется длиной values, поэтому он всегда соответствует положению значения.
export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];
  const add = (condition, value) => {
    values.push(value);
    conditions.push(condition.replace('$n', `$${values.length}`));
  };

  // Порядок условий фиксирован. Проверки на null/undefined (а не на «ложность»),
  // чтобы значение completed = false не терялось.
  if (filters.completed !== null && filters.completed !== undefined) add('completed = $n', filters.completed);
  if (filters.priority !== null && filters.priority !== undefined) add('priority = $n', filters.priority);
  if (filters.categoryId !== null && filters.categoryId !== undefined) add('category_id = $n', filters.categoryId);
  if (typeof filters.q === 'string' && filters.q !== '') {
    // Буквальный поиск: %, _ и \ экранируются, а внешние % добавляются уже после этого.
    add("title ILIKE $n ESCAPE '\\'", `%${escapeLikePattern(filters.q)}%`);
  }

  const where = conditions.length > 0 ? `\n  WHERE ${conditions.join('\n    AND ')}` : '';
  return {
    text: `SELECT ${taskColumns}\n  FROM public.tasks${where}\n  ORDER BY id`,
    values,
  };
}

// Разрешённые поля PATCH и соответствующие колонки. Порядок SET не зависит от порядка
// ключей во входном JSON. Имена колонок берутся только из этого списка.
const UPDATABLE_COLUMNS = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function buildUpdateTaskQuery(id, changes) {
  const names = Object.keys(changes);
  if (names.length === 0) {
    throw new Error('Нет полей для изменения.');
  }
  const unknown = names.filter(name => !UPDATABLE_COLUMNS.some(([field]) => field === name));
  if (unknown.length > 0) {
    throw new Error(`Неизвестные поля для изменения: ${unknown.join(', ')}.`);
  }

  const assignments = [];
  const values = [];
  for (const [field, column] of UPDATABLE_COLUMNS) {
    // Наличие свойства, а не truthy-проверка: completed: false должен попасть в запрос.
    if (!Object.hasOwn(changes, field)) continue;
    values.push(changes[field]);
    assignments.push(`${column} = $${values.length}`);
  }

  values.push(id); // id всегда последний параметр
  return {
    text: `UPDATE public.tasks\n  SET ${assignments.join(', ')}\n  WHERE id = $${values.length}\n  RETURNING ${taskColumns}`,
    values,
  };
}
