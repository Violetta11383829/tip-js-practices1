import { ApiError } from './errors.js';

const POST_FIELDS = ['title', 'priority', 'categoryId'];
const PATCH_FIELDS = ['title', 'priority', 'categoryId', 'completed'];
const PRIORITIES = new Set(['low', 'medium', 'high']);
const MAX_TITLE_LENGTH = 100;

// categoryIds — Set существующих id категорий. Возвращает НОВЫЙ объект только с
// нормализованными разрешёнными полями; входной объект не изменяется.
// partial=false (POST): title, priority, categoryId обязательны; completed и id запрещены.
// partial=true (PATCH): нужно хотя бы одно из title, priority, categoryId, completed; id запрещён.
export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  if (!(categoryIds instanceof Set)) {
    throw new TypeError('categoryIds должен быть Set идентификаторов категорий.');
  }

  // Object.create(null): имя поля из JSON (например, __proto__) становится обычным ключом,
  // а не меняет прототип объекта details.
  const details = Object.create(null);
  const fail = () => {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  };

  // Тело должно быть именно объектом: массив, строка, число, boolean и null отклоняются.
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    details.body = 'Тело запроса должно быть JSON-объектом.';
    return fail();
  }

  const allowed = partial ? PATCH_FIELDS : POST_FIELDS;
  const names = Object.keys(value);

  // Каждое неизвестное или запрещённое имя даёт отдельную ошибку.
  for (const name of names) {
    if (allowed.includes(name)) continue;
    if (name === 'id') details.id = 'Идентификатор задаёт сервер, его нельзя передавать.';
    else if (name === 'completed') details.completed = 'Статус при создании задаёт сервер.';
    else details[name] = 'Неизвестное поле.';
  }

  if (partial && names.length === 0) {
    details.body = 'Для обновления нужно передать хотя бы одно поле.';
  }

  const has = (name) => Object.hasOwn(value, name);
  const result = {};

  // Поле проверяется, если оно передано; при POST отсутствие обязательного поля — ошибка.
  if (has('title')) {
    if (typeof value.title !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const title = value.title.trim();
      if (title.length === 0) details.title = 'Название не должно быть пустым.';
      else if (title.length > MAX_TITLE_LENGTH) {
        details.title = `Название не должно быть длиннее ${MAX_TITLE_LENGTH} символов.`;
      } else result.title = title;
    }
  } else if (!partial) {
    details.title = 'Название обязательно.';
  }

  if (has('priority')) {
    if (typeof value.priority !== 'string' || !PRIORITIES.has(value.priority)) {
      details.priority = 'Приоритет должен быть low, medium или high.';
    } else result.priority = value.priority;
  } else if (!partial) {
    details.priority = 'Приоритет обязателен.';
  }

  // Строка '2' не преобразуется в число: тело JSON уже передаёт числа числами.
  if (has('categoryId')) {
    const id = value.categoryId;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
      details.categoryId = 'Категория должна быть положительным целым числом.';
    } else if (!categoryIds.has(id)) {
      details.categoryId = 'Неизвестная категория.';
    } else result.categoryId = id;
  } else if (!partial) {
    details.categoryId = 'Категория обязательна.';
  }

  if (partial && has('completed')) {
    if (typeof value.completed !== 'boolean') {
      details.completed = 'Статус должен быть true или false.';
    } else result.completed = value.completed; // false сохраняется
  }

  // Если найдена хотя бы одна ошибка, не применяется ни одно изменение.
  if (Object.keys(details).length > 0) return fail();
  return result;
}
