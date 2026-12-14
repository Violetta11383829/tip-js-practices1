# История изменений

## 1.0.0

### Добавлено

- Маршруты `/health/live` и `/health/ready`, а также метрики uptime и памяти в `/api/health`.
- Структурированные JSON-логи с request id, длительностью запроса и скрытием секретов.
- Корректное завершение по SIGINT/SIGTERM с ограничением по времени.
- Двухэтапный Dockerfile, `compose.yaml` с PostgreSQL и workflow GitHub Actions.

### Изменено

- Конфигурация расширена: `API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION`.
- Свободный текст в консоли заменён событиями `server_started`, `http_request`, `shutdown_*`.

### Исправлено

- В production запрещён `ENABLE_DEBUG_RESET=true`, чтобы опасный маршрут нельзя было включить случайно.
