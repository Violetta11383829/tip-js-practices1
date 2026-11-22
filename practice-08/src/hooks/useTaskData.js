import { useCallback, useEffect, useRef, useState } from 'react';

// Основное задание ПР8: связывает React-интерфейс с HTTP API.
// api передаётся зависимостью, поэтому хук проверяется без настоящей сети.
export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null); // ошибка загрузки (GET)
  const [mutationError, setMutationError] = useState(null); // ошибка изменения (POST/PATCH/DELETE)
  const [pending, setPending] = useState(false);
  // Счётчик обновлений: его изменение перезапускает эффект загрузки (refresh и успешная мутация).
  const [revision, setRevision] = useState(0);

  // mountedRef: компонент ещё на экране. mutationRef: AbortController выполняющейся мутации.
  // Ссылки (ref) изменяются синхронно и не вызывают повторного рендера.
  const mountedRef = useRef(false);
  const mutationRef = useRef(null);

  // Фильтры берутся как отдельные строки, чтобы новый объект с теми же значениями
  // не запускал лишнюю загрузку.
  const { q, completed, priority, categoryId } = filters;

  // Служебный эффект монтирования. В StrictMode React имитирует размонтирование и повторный
  // монтаж, поэтому признак активности восстанавливается именно в setup, а не только в начале.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationRef.current?.abort(); // размонтирование отменяет и текущую мутацию
    };
  }, []);

  // Загрузка: при смене фильтров и при изменении revision.
  useEffect(() => {
    const controller = new AbortController();
    let active = true; // признак актуальности именно этого запуска эффекта

    setStatus('loading');
    setError(null); // старый снимок не очищается: данные остаются видимыми

    api
      .loadInitialData({ q, completed, priority, categoryId }, { signal: controller.signal })
      .then((result) => {
        if (!active) return; // запоздавший успех
        setSnapshot(result);
        setStatus('ready');
      })
      .catch((caught) => {
        if (!active) return; // запоздавшая ошибка или отмена не меняют состояние
        setError(caught);
        setStatus('error');
      });

    // Cleanup: прежний запрос отменяется, а его результат больше не принимается.
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  // Общая функция мутации. Возвращает Promise<boolean>: true только после подтверждённого успеха.
  const mutate = useCallback(async (operation) => {
    // Блокировка работает сразу (через ref), а не после следующего рендера:
    // два синхронных вызова подряд создают только одну мутацию.
    if (!mountedRef.current || mutationRef.current !== null) return false;

    const controller = new AbortController();
    mutationRef.current = controller;
    setPending(true);
    setMutationError(null);

    try {
      await operation(controller.signal);
      if (!mountedRef.current || controller.signal.aborted) return false;
      // Новый GET выполняет эффект загрузки с АКТУАЛЬНЫМИ фильтрами.
      setRevision((value) => value + 1);
      return true;
    } catch (caught) {
      if (mountedRef.current && !controller.signal.aborted) setMutationError(caught);
      return false;
    } finally {
      // Освобождается только контроллер своей операции: старый вызов не затирает новый.
      if (mutationRef.current === controller) mutationRef.current = null;
      if (mountedRef.current) setPending(false);
    }
  }, []);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const saveTask = useCallback(
    (id, value) =>
      mutate((signal) =>
        id === null ? api.createTask(value, { signal }) : api.updateTask(id, value, { signal }),
      ),
    [api, mutate],
  );
  const toggleTask = useCallback(
    (task) => mutate((signal) => api.setTaskCompleted(task.id, !task.completed, { signal })),
    [api, mutate],
  );
  const deleteTask = useCallback(
    (id) => mutate((signal) => api.deleteTask(id, { signal })),
    [api, mutate],
  );
  const resetData = useCallback(
    () => mutate((signal) => api.resetDemoData({ signal })),
    [api, mutate],
  );

  return {
    snapshot, status, error, mutationError, pending,
    refresh, saveTask, toggleTask, deleteTask, resetData,
  };
}
