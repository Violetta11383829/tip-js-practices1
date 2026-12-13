# Практическая работа № 12. Подключение API к базе данных

## Данные работы

| Поле | Значение |
|---|---|
| Имя | Чижова Виолетта |
| Группа | ЭФБО-13-25 |
| Вариант | 6 («Проверка пользовательского интерфейса») |
| Node.js | v24.21.0 |
| Операционная система | macOS 26.2 (сборка 25C56) |
| СУБД | PostgreSQL 18, библиотека `pg` |

## Запуск

```bash
npm ci
cp .env.example .env   # указать пароль роли tip_app и имя базы
psql -X -h 127.0.0.1 -p 5432 -U tip_app -d tip_tasks_api -v ON_ERROR_STOP=1 -1 -f sql/01_schema.sql
psql -X -h 127.0.0.1 -p 5432 -U tip_app -d tip_tasks_api -v ON_ERROR_STOP=1 -1 -f sql/02_seed.sql
npm start          # API на порту 5505
npm test           # все проверки; database.test.js пропускается без DATABASE_URL
npm run check:db   # проверка с настоящей PostgreSQL
```

## Что реализовано

| Файл | Суть |
|---|---|
| `src/query-builders.js` | `buildListTasksQuery(filters)` собирает `WHERE` только из фиксированных фрагментов, значения идут отдельно (`$1`, `$2`); `false` не теряется (`!== null`); поиск через `ILIKE ... ESCAPE '\\'` с экранированием `%`, `_`, `\\`. `buildUpdateTaskQuery(id, changes)`: фиксированный порядок `SET`, неизвестные поля отклоняются, `id` последним параметром |
| `src/store.js` | `getTask`, `createTask` (`completed` задаёт `DEFAULT`, `id` — identity), `updateTask` (`RETURNING`, пустой результат даёт `null`), `deleteTask` (`rowCount === 1`), `reset` — транзакция на одном `client` (`BEGIN` … `COMMIT`/`ROLLBACK`, `release` в `finally`), затем `setval` |

## Результаты проверок

- `check:queries`: **14 из 14** (построители и хранилище на подменённом пуле).
- `check:api`: **11 из 11** (маршруты на подменённом хранилище).
- `check:db` (настоящая PostgreSQL): **не выполнялся**, в моей среде нет PostgreSQL.



## Вывод

Значения никогда не склеиваются в текст SQL: так закрыта SQL-инъекция. Транзакция сброса выполняется на одном соединении, поэтому либо применяется целиком, либо откатывается.
