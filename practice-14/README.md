# TIP: API задач на Express + PostgreSQL (ПР14, релиз 1.0.0)

## Данные работы

| Поле | Значение |
|---|---|
| Имя | Чижова Виолетта |
| Группа | ЭФБО-13-25 |
| Вариант | 6 («Проверка пользовательского интерфейса») |
| Node.js | v24.21.0 |
| Операционная система | macOS 26.2 (сборка 25C56) |
| СУБД | PostgreSQL 18, библиотека `pg` |

REST API учебного списка задач: Node.js 24, Express 5, PostgreSQL 17. Релизная версия содержит
проверки состояния, структурированные JSON-логи, корректное завершение, Docker-образ,
запуск через Docker Compose и CI в GitHub Actions.

## Архитектура

```text
клиент ──HTTP──▶ Express (requestLogger → CORS → /health, /api) ──pg Pool──▶ PostgreSQL
                      │
                      └─ JSON-логи в stdout (по одной записи на строку)
```

## Требования

Node.js 24.x, npm, Git, Docker Engine с Docker Compose v2 (для контейнерного запуска).

## Быстрый локальный запуск

```bash
cp .env.example .env        # заменить CHANGE_ME на локальный пароль
npm ci
npm run db:prepare          # схема и исходные данные (нужна пустая учебная база)
npm start
```

## Запуск в контейнерах

```bash
docker compose up --build -d
docker compose ps
npm run smoke
docker compose logs --tail=50 api
docker compose down         # данные сохраняются; `down -v` удаляет volume БД
```

## Переменные окружения

| Переменная                                          | По умолчанию  | Назначение                                     |
| --------------------------------------------------- | ------------- | ---------------------------------------------- |
| `DATABASE_URL`                                      | —             | строка подключения (секрет, в Git не хранится) |
| `API_HOST`                                          | `127.0.0.1`   | адрес прослушивания (`0.0.0.0` в контейнере)   |
| `API_PORT`                                          | `5505`        | порт 1024–65535                                |
| `ENABLE_DEBUG_RESET`                                | `false`       | маршрут сброса данных; запрещён в production   |
| `NODE_ENV`                                          | `development` | `development`, `test`, `production`            |
| `LOG_LEVEL`                                         | `info`        | `debug`, `info`, `warn`, `error`               |
| `RELEASE_VERSION`                                   | `0.0.0-local` | версия, возвращаемая в `/health/ready`         |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | см. compose   | параметры контейнера PostgreSQL                |

## Проверки

```bash
npm run quality        # prettier, eslint, маркеры тестов, unit + HTTP, покрытие
npm run test:db        # тесты на отдельной базе PostgreSQL (нужен DATABASE_URL)
npm run release:check  # quality + db:prepare + test:db + проверка релизных файлов
```

## Endpoints состояния

| Маршрут             | Назначение                                                               |
| ------------------- | ------------------------------------------------------------------------ |
| `GET /health/live`  | liveness: процесс отвечает, PostgreSQL не вызывается                     |
| `GET /health/ready` | readiness: `200` при доступной БД, `503` без внутренних деталей при сбое |
| `GET /api/health`   | статус `ok`, связь с БД, `uptimeSeconds` и память процесса               |

## Известные ограничения

Учебный проект: нет аутентификации, миграций схемы и метрик Prometheus; схема создаётся
SQL-скриптами при первом запуске пустого volume; пароль из `.env` не подходит для публичных стендов.

## Релиз

Версия `1.0.0`. Релизный коммит и тег указываются в GitHub после зелёного workflow `Quality`.
