const PRIORITY_LABELS = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

// Карточка не хранит копию задачи: она показывает актуальные props родителя.
// Название выводится как текст JSX, поэтому разметка в названии не исполняется.
export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li className={task.completed ? 'task-item is-completed' : 'task-item'}>
      <h3 className="task-title">{task.title}</h3>
      <p className="task-meta">
        <strong>{task.completed ? 'Выполнена' : 'В работе'}</strong> · Приоритет:{' '}
        {PRIORITY_LABELS[task.priority] ?? task.priority} · Категория: {categoryName}
      </p>
      <div className="actions">
        <button
          type="button"
          aria-pressed={task.completed}
          aria-label={`${task.completed ? 'Вернуть в работу' : 'Отметить выполненной'}: ${task.title}`}
          onClick={() => onToggle(task.id)}
        >
          {task.completed ? 'Вернуть в работу' : 'Выполнена'}
        </button>
        <button type="button" aria-label={`Изменить: ${task.title}`} onClick={() => onEdit(task.id)}>
          Изменить
        </button>
        <button type="button" aria-label={`Удалить: ${task.title}`} onClick={() => onDelete(task.id)}>
          Удалить
        </button>
      </div>
    </li>
  );
}
