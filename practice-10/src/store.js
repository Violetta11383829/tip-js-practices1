import { categories as seedCategories, tasks as seedTasks } from './data.js';
import { selectTasks, findTask } from './task-service.js';
const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

export function createStore() {
  let tasks;
  let nextId;
  const categories = seedCategories.map(item => ({ ...item }));
  function reset() {
    tasks = seedTasks.map(item => ({ ...item }));
    nextId = Math.max(0, ...tasks.map(item => item.id)) + 1;
    return { reset: true, total: tasks.length };
  }
  reset();
  return {
    listTasks: (filters = noFilters) => selectTasks(tasks, filters).map(item => ({ ...item })),
    getTask: id => { const task = findTask(tasks, id); return task ? { ...task } : null; },
    listCategories: () => categories.map(item => ({ ...item })),
    reset,
    createTask(value) {
      // value уже проверен. id и completed назначает сервер; поля копируются явно,
      // поэтому изменение входного объекта позже не меняет хранилище.
      const task = {
        id: nextId,
        title: value.title,
        completed: false,
        priority: value.priority,
        categoryId: value.categoryId,
      };
      tasks.push(task);
      nextId += 1; // id не берётся из длины массива и после удаления не уменьшается
      return { ...task };
    },
    updateTask(id, changes) {
      const index = tasks.findIndex(item => item.id === id);
      if (index === -1) return null;
      const updated = { ...tasks[index] };
      // Применяются только переданные разрешённые поля; id остаётся прежним.
      for (const name of ['title', 'priority', 'categoryId', 'completed']) {
        if (Object.hasOwn(changes, name)) updated[name] = changes[name];
      }
      tasks[index] = updated;
      return { ...updated };
    },
    deleteTask(id) {
      const index = tasks.findIndex(item => item.id === id);
      if (index === -1) return false;
      tasks.splice(index, 1); // удаляется только найденная запись
      return true;
    },
  };
}
