import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

// Черновик хранит строки, как поля HTML: категория переводится в число при проверке.
function createDraft(task, categories) {
  if (task !== null) {
    return { title: task.title, priority: task.priority, categoryId: String(task.categoryId) };
  }
  return { title: '', priority: 'medium', categoryId: String(categories[0]?.id ?? '') };
}

// Режим переключается родителем через key: при смене задачи форма создаётся заново,
// поэтому черновик предыдущей задачи не переносится.
export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => createDraft(initialTask, categories));
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const editing = initialTask !== null;

  const change = (name, value) => setDraft((previous) => ({ ...previous, [name]: value }));

  function handleSubmit(event) {
    event.preventDefault();

    const checked = validateTaskDraft(draft, categories);
    setErrors(checked.errors); // ошибки всех полей сразу
    if (!checked.valid) {
      setSaveError('');
      return; // значения ввода сохраняются, onSave не вызывается
    }

    const saved = onSave(checked.value);
    if (saved !== true) {
      setSaveError('Не удалось сохранить: задача уже отсутствует в списке.');
      return; // черновик сохраняется
    }
    setSaveError('');
    setDraft(createDraft(null, categories)); // очистка только после успешного сохранения
  }

  const describe = (name) => (errors[name] ? `task-${name}-error` : undefined);

  return (
    <section aria-label="Форма задачи">
      <h2>{editing ? 'Редактирование задачи' : 'Добавление задачи'}</h2>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="task-title">Название</label>
        <input
          id="task-title"
          type="text"
          value={draft.title}
          aria-invalid={errors.title ? 'true' : undefined}
          aria-describedby={describe('title')}
          onChange={(event) => change('title', event.target.value)}
        />
        {errors.title && <p id="task-title-error" className="error">{errors.title}</p>}

        <label htmlFor="task-priority">Приоритет</label>
        <select
          id="task-priority"
          value={draft.priority}
          aria-invalid={errors.priority ? 'true' : undefined}
          aria-describedby={describe('priority')}
          onChange={(event) => change('priority', event.target.value)}
        >
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>
        {errors.priority && <p id="task-priority-error" className="error">{errors.priority}</p>}

        <label htmlFor="task-categoryId">Категория</label>
        <select
          id="task-categoryId"
          value={draft.categoryId}
          aria-invalid={errors.categoryId ? 'true' : undefined}
          aria-describedby={describe('categoryId')}
          onChange={(event) => change('categoryId', event.target.value)}
        >
          <option value="">Выберите категорию</option>
          {categories.map((category) => (
            <option key={category.id} value={String(category.id)}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.categoryId && <p id="task-categoryId-error" className="error">{errors.categoryId}</p>}

        <div className="actions">
          <button type="submit">{editing ? 'Сохранить изменения' : 'Добавить задачу'}</button>
          {editing && (
            <button type="button" onClick={onCancel}>
              Отмена
            </button>
          )}
        </div>
        {saveError && <p role="alert">{saveError}</p>}
      </form>
    </section>
  );
}
