import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import { addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

// Следующий id считается по ПОЛНОМУ массиву, а не по видимой выборке и не по длине.
function getNextId(previousTasks) {
  return previousTasks.reduce((max, task) => Math.max(max, task.id), 0) + 1;
}

// App — владелец общего состояния: задач, фильтров и id редактируемой задачи.
export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map((task) => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');

  // Производные значения вычисляются при рендере: отдельного состояния и useEffect не нужно.
  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = editingId === null ? null : (tasks.find((task) => task.id === editingId) ?? null);

  function handleSave(value) {
    if (editingId === null) {
      setTasks((previous) => addTask(previous, value, getNextId(previous)));
      const hidden = selectTasks([{ id: 0, ...value, completed: false }], filters).length === 0;
      setMessage(
        hidden
          ? `Задача «${value.title}» добавлена, но скрыта текущими фильтрами.`
          : `Задача «${value.title}» добавлена.`,
      );
      return true;
    }

    // Редактируемая задача могла исчезнуть: тогда сохранение не состоялось.
    if (editingTask === null) {
      setEditingId(null);
      return false;
    }
    setTasks((previous) => updateTask(previous, editingId, value));
    setEditingId(null);
    setMessage('Изменения сохранены.');
    return true;
  }

  function handleToggle(id) {
    setTasks((previous) => toggleTask(previous, id));
    setMessage('Статус задачи изменён.');
  }

  function handleEdit(id) {
    setEditingId(id);
    setMessage('');
  }

  function handleCancel() {
    setEditingId(null);
    setMessage('');
  }

  function handleDelete(id) {
    const task = tasks.find((item) => item.id === id);
    if (task === undefined) return;
    // Подтверждение выполняется ДО setTasks: при отказе ничего не меняется.
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;

    setTasks((previous) => removeTask(previous, id));
    if (editingId === id) setEditingId(null); // удалена редактируемая запись
    setMessage('Задача удалена.');
  }

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7: данные в памяти. Обновление страницы восстанавливает исходный набор.</p>
      <p role="status" className="message">{message}</p>
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={handleSave}
        onCancel={handleCancel}
      />
      <TaskList
        tasks={visibleTasks}
        categories={categories}
        onToggle={handleToggle}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </main>
  );
}
