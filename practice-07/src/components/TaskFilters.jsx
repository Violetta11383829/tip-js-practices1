const STATUS_OPTIONS = [
  { value: '', label: 'Все' },
  { value: 'false', label: 'В работе' },
  { value: 'true', label: 'Завершённые' },
];
const EMPTY_FILTERS = { q: '', completed: '', priority: '', categoryId: '' };

// Все четыре поля управляются значениями из filters; компонент своего состояния не хранит.
export default function TaskFilters({ filters, categories, onChange }) {
  const change = (name, value) => onChange({ ...filters, [name]: value });

  return (
    <section aria-label="Фильтры">
      <h2>Фильтры</h2>

      <label htmlFor="filter-query">Поиск по названию</label>
      <input
        id="filter-query"
        type="search"
        value={filters.q}
        onChange={(event) => change('q', event.target.value)}
      />

      <div role="group" aria-labelledby="filter-status-label" className="filter-group">
        <p id="filter-status-label" className="group-label">Статус</p>
        {STATUS_OPTIONS.map((option) => {
          const active = filters.completed === option.value;
          return (
            <button
              key={option.value}
              type="button"
              className={active ? 'is-active' : undefined}
              aria-pressed={active}
              onClick={() => change('completed', option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <label htmlFor="filter-priority">Приоритет</label>
      <select
        id="filter-priority"
        value={filters.priority}
        onChange={(event) => change('priority', event.target.value)}
      >
        <option value="">Все</option>
        <option value="low">Низкий</option>
        <option value="medium">Средний</option>
        <option value="high">Высокий</option>
      </select>

      <label htmlFor="filter-category">Категория</label>
      <select
        id="filter-category"
        value={filters.categoryId}
        onChange={(event) => change('categoryId', event.target.value)}
      >
        <option value="">Все</option>
        {categories.map((category) => (
          <option key={category.id} value={String(category.id)}>
            {category.name}
          </option>
        ))}
      </select>

      <div className="actions">
        <button type="button" onClick={() => onChange({ ...EMPTY_FILTERS })}>
          Сбросить фильтры
        </button>
      </div>
    </section>
  );
}
