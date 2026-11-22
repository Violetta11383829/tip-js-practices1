import { ApiError } from './errors.js';

const ALLOWED_PARAMS = new Set(['completed', 'priority', 'categoryId', 'q']);
const PRIORITIES = new Set(['low', 'medium', 'high']);
const MAX_Q_LENGTH = 100;
const MAX_TITLE_LENGTH = 100;

function invalidQuery(message) {
  return new ApiError(400, 'INVALID_QUERY', message);
}

// raw: строка; результат: безопасное положительное целое либо null.
// Строка проверяется регулярным выражением целиком: parseInt('4abc') дал бы 4.
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

// URLSearchParams -> { completed: boolean|null, priority: string|null,
// categoryId: number|null, q: string }. Ошибка: ApiError(400, 'INVALID_QUERY', ...).
export function parseFilters(searchParams) {
  // Неизвестные имена и любые повторения отклоняются, даже если значения одинаковы.
  const seen = new Set();
  for (const name of searchParams.keys()) {
    if (!ALLOWED_PARAMS.has(name)) throw invalidQuery(`Неизвестный параметр: ${name}.`);
    if (seen.has(name)) throw invalidQuery(`Параметр ${name} нельзя повторять.`);
    seen.add(name);
  }

  const filters = { completed: null, priority: null, categoryId: null, q: '' };

  if (searchParams.has('completed')) {
    const value = searchParams.get('completed');
    // Только строки true и false: Boolean('false') дал бы true.
    if (value === 'true') filters.completed = true;
    else if (value === 'false') filters.completed = false;
    else throw invalidQuery('completed должен быть true или false.');
  }

  if (searchParams.has('priority')) {
    const value = searchParams.get('priority');
    if (!PRIORITIES.has(value)) throw invalidQuery('priority должен быть low, medium или high.');
    filters.priority = value;
  }

  if (searchParams.has('categoryId')) {
    const id = parsePositiveId(searchParams.get('categoryId'));
    if (id === null) throw invalidQuery('categoryId должен быть положительным целым числом.');
    filters.categoryId = id;
  }

  if (searchParams.has('q')) {
    const text = searchParams.get('q').trim();
    if (text.length > MAX_Q_LENGTH) throw invalidQuery(`q не должен быть длиннее ${MAX_Q_LENGTH} символов.`);
    filters.q = text;
  }

  return filters;
}

// Дополнительно (для КР 3): проверка черновика задачи из тела POST-запроса.
// Возвращает { valid, value, errors }; сообщения привязаны к именам полей.
// Сервер обязан проверять данные сам: клиентские атрибуты вроде required обходятся прямым запросом.
export function parseTaskDraft(body) {
  const source = body !== null && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = {};

  let title = '';
  if (typeof source.title !== 'string') {
    errors.title = 'Поле title обязательно и должно быть строкой.';
  } else {
    title = source.title.trim();
    if (title.length === 0) errors.title = 'Название не должно быть пустым.';
    else if (title.length > MAX_TITLE_LENGTH) {
      errors.title = `Название не должно быть длиннее ${MAX_TITLE_LENGTH} символов.`;
    }
  }

  if (source.priority !== undefined && !PRIORITIES.has(source.priority)) {
    errors.priority = 'priority должен быть low, medium или high.';
  }

  if (source.categoryId !== undefined
    && !(Number.isSafeInteger(source.categoryId) && source.categoryId > 0)) {
    errors.categoryId = 'categoryId должен быть положительным целым числом.';
  }

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return {
    valid: true,
    value: { title, priority: source.priority ?? 'medium', categoryId: source.categoryId ?? null },
    errors: {},
  };
}
