// Статистика всегда считается по полному набору задач, а не по текущей выборке.
export default function TaskStats({ stats }) {
  return (
    <section aria-label="Статистика">
      <h2>Статистика</h2>
      <p className="stats">
        Всего: <strong>{stats.total}</strong> · Выполнено: <strong>{stats.completed}</strong> · В работе:{' '}
        <strong>{stats.active}</strong>
      </p>
    </section>
  );
}
