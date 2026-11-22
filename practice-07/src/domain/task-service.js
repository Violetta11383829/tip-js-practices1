// Чистые функции: без React, DOM, сети, случайных значений и изменения аргументов.
// Точные контракты и допустимые входы приведены в методичке.

const PRIORITIES = ['low', 'medium', 'high'];
const MAX_TITLE_LENGTH = 100;

// Категория приходит из <select> строкой, поэтому она явно преобразуется в число.
// '2x' и '1.5' не принимаются: parseInt('2x') дал бы 2, а Number('2x') даёт NaN.
function parseCategoryId(raw) {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string' && /^[0-9]+$/.test(raw.trim())) {
    const value = Number(raw.trim());
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  return null;
}

// Возвращает { valid, value, errors }. Ошибки всех неверных полей собираются сразу.
export function validateTaskDraft(draft, categories) {
  const source = draft !== null && typeof draft === 'object' ? draft : {};
  const errors = {};

  let title = '';
  if (typeof source.title !== 'string') {
    errors.title = 'Название должно быть строкой.';
  } else {
    title = source.title.trim();
    if (title.length === 0) {
      errors.title = 'Введите название задачи.';
    } else if (title.length > MAX_TITLE_LENGTH) {
      errors.title = `Название должно содержать от 1 до ${MAX_TITLE_LENGTH} символов.`;
    }
  }

  if (!PRIORITIES.includes(source.priority)) {
    errors.priority = 'Выберите приоритет: низкий, средний или высокий.';
  }

  const categoryId = parseCategoryId(source.categoryId);
  if (categoryId === null) {
    errors.categoryId = 'Выберите категорию.';
  } else if (!categories.some((category) => category.id === categoryId)) {
    errors.categoryId = 'Выбранной категории нет в списке.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, value: null, errors };
  }
  return { valid: true, value: { title, priority: source.priority, categoryId }, errors: {} };
}

// Пустая строка отключает фильтр; непустые объединяются условием И; порядок сохраняется.
// Статус сравнивается со строками 'true' и 'false': Boolean('false') равно true.
export function selectTasks(tasks, filters) {
  const query = filters.q.trim().toLowerCase();
  return tasks.filter((task) => {
    if (query !== '' && !task.title.toLowerCase().includes(query)) return false;
    if (filters.completed === 'true' && task.completed !== true) return false;
    if (filters.completed === 'false' && task.completed !== false) return false;
    if (filters.priority !== '' && task.priority !== filters.priority) return false;
    if (filters.categoryId !== '' && String(task.categoryId) !== filters.categoryId) return false;
    return true;
  });
}

// Статистика считается по всему набору, а не по отфильтрованной выборке.
export function getTaskStats(tasks) {
  const completed = tasks.filter((task) => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, value, id) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('id должен быть положительным целым числом.');
  }
  if (tasks.some((task) => task.id === id)) {
    throw new Error(`Задача с id ${id} уже существует.`);
  }
  return [...tasks, { id, ...value, completed: false }];
}

// Для неизвестного id содержимое набора не меняется (возвращается та же ссылка).
function changeTask(tasks, id, change) {
  if (!tasks.some((task) => task.id === id)) return tasks;
  return tasks.map((task) => (task.id === id ? change(task) : task));
}

export function updateTask(tasks, id, value) {
  return changeTask(tasks, id, (task) => ({
    ...task,
    title: value.title,
    priority: value.priority,
    categoryId: value.categoryId,
  }));
}

export function toggleTask(tasks, id) {
  return changeTask(tasks, id, (task) => ({ ...task, completed: !task.completed }));
}

export function removeTask(tasks, id) {
  if (!tasks.some((task) => task.id === id)) return tasks;
  return tasks.filter((task) => task.id !== id);
}
