// КР4, задание 3. Сборка SQL по фильтру { completed: false } и вывод текста запроса в лог.
// Запуск из корня репозитория: node kr4/task3_sql_log.js
import { buildListTasksQuery } from '../practice-12/src/query-builders.js';

const query = buildListTasksQuery({ completed: false });

console.log('SQL-запрос:');
console.log(query.text);
console.log('Значения параметров:', query.values);
