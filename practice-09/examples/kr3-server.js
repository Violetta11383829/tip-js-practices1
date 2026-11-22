// Демонстрация для КР 3 (задание 4): тот же API ПР9 плюс POST /api/tasks с серверной валидацией.
// В самой ПР9 запись запрещена (405): сохранение задач появляется в ПР10. Здесь проверяется
// только тело запроса: невалидные данные дают 400, корректный черновик принимается проверкой.
// Запуск: npm run kr3   (порт 5506; другой порт: npm run kr3 -- 5516)
import express from 'express';
import { createApp } from '../src/app.js';
import { ApiError, errorHandler } from '../src/errors.js';
import { parseTaskDraft } from '../src/validation.js';

const raw = process.argv[2] ?? '5506';
const port = Number(raw);
if (!/^\d+$/.test(raw) || port < 1024 || port > 65535) {
  console.error('Порт должен быть целым числом от 1024 до 65535.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Cache-Control': 'no-store',
  });
  next();
});

// Маршрут POST стоит ДО приложения ПР9, иначе его перехватил бы ответ 405.
app.post('/api/tasks', express.json(), (req, res) => {
  const checked = parseTaskDraft(req.body);
  if (!checked.valid) {
    // Ошибка описывает каждое неверное поле; сервер продолжает работать.
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные задачи некорректны.', checked.errors);
  }
  // Корректный черновик: запись в хранилище выполняется в ПР10.
  throw new ApiError(501, 'NOT_IMPLEMENTED', 'Черновик корректен, но сохранение задач реализуется в ПР10.');
});

// Некорректный JSON в теле: отдельный код вместо аварийного ответа 500.
app.use((error, req, res, next) => {
  if (error?.type === 'entity.parse.failed') {
    return next(new ApiError(400, 'INVALID_JSON', 'Тело запроса не является корректным JSON.'));
  }
  return next(error);
});
app.use(createApp());
app.use(errorHandler);

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`Демонстрация КР 3: http://127.0.0.1:${port}/api (POST /api/tasks проверяет тело)`);
  console.log('Остановка: Ctrl+C.');
});
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Порт ${port} занят.` : error.message);
  process.exitCode = 1;
});
