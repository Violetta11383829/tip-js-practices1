import { ApiError } from './errors.js';
import { jsonBody } from './json-body.js';
import { requireTask } from './task-resource.js';
import { validateTaskInput } from './task-validation.js';

// Маршруты записи (POST, PATCH, DELETE) отделены от чтения (routes.js).
// Разбор JSON подключён только к методам с телом; DELETE тела не имеет.
export function registerWriteRoutes(router, store) {
  const getCategoryIds = () => new Set(store.listCategories().map(item => item.id));

  router.post('/tasks', ...jsonBody, (req, res) => {
    const value = validateTaskInput(req.body, { partial: false, categoryIds: getCategoryIds() });
    const task = store.createTask(value);
    res.status(201).set('Location', `/api/tasks/${task.id}`).json({ data: task });
  });

  // Порядок middleware: requireTask (id и наличие записи) выполняется раньше разбора тела.
  router.patch('/tasks/:id', requireTask(store), ...jsonBody, (req, res) => {
    const changes = validateTaskInput(req.body, { partial: true, categoryIds: getCategoryIds() });
    const task = store.updateTask(req.task.id, changes);
    // Запись могла исчезнуть между проверкой и обновлением: null означает 404, а не 200.
    if (task === null) {
      throw new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id: req.task.id });
    }
    res.json({ data: task });
  });

  router.delete('/tasks/:id', requireTask(store), (req, res) => {
    if (!store.deleteTask(req.task.id)) {
      throw new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id: req.task.id });
    }
    res.status(204).end(); // без JSON и без тела
  });
}
