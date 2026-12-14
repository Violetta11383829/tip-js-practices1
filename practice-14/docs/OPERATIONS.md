# Эксплуатационная памятка

## Запуск

`docker compose up --build -d`, затем `docker compose ps`: оба сервиса должны быть `healthy`/`running`.

## Проверка состояния

```bash
curl http://localhost:5505/health/live    # {"status":"ok"}
curl http://localhost:5505/health/ready   # {"status":"ready","version":"1.0.0"}
npm run smoke
```

## Остановка

`docker compose down` отправляет SIGTERM: сервер перестаёт принимать запросы, закрывает pool и
пишет событие `shutdown_completed`. Данные базы сохраняются в named volume.

## Резервирование и восстановление

```bash
docker compose exec db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup.sql
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"' < backup.sql
```

Восстановление выполняется в пустую учебную базу. Файл дампа в Git не добавляется.

## Диагностика

| Симптом                           | Проверка                                        | Безопасное действие                                        |
| --------------------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| `/health/ready` возвращает 503    | `docker compose ps`, `logs db`                  | дождаться готовности БД или перезапустить только `db`      |
| API не стартует, `startup_failed` | `docker compose logs --tail=50 api`             | проверить `.env`: `DATABASE_URL`, `API_PORT`, `LOG_LEVEL`  |
| Порт 5505 занят                   | событие `server_error` с `EADDRINUSE`           | изменить `API_PORT` в `.env` или остановить другой процесс |
| Контейнер `api` перезапускается   | `docker compose ps`, healthcheck `/health/live` | изучить лог причины; не отключать healthcheck              |

**Внимание:** `docker compose down -v` удаляет данные БД; применять только к учебному проекту.

## Известные ограничения

Одна реплика API, одна база без репликации, логи только в stdout.
