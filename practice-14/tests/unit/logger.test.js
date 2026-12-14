import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function capture(level = 'debug') {
  const lines = [];
  const logger = createLogger({
    level,
    output: (line) => lines.push(line),
    clock: () => new Date('2026-01-02T03:04:05.000Z'),
  });
  return { lines, logger };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const { lines, logger } = capture();
  logger.info('server_started', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.ok(lines[0].endsWith('\n'));
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp: '2026-01-02T03:04:05.000Z',
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const { lines, logger } = capture('warn');
  logger.debug('a');
  logger.info('b');
  logger.warn('c');
  logger.error('d');
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).event),
    ['c', 'd'],
  );
  assert.throws(() => createLogger({ level: 'trace' }), /уровень/i);
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const { lines, logger } = capture();
  logger.info('check', {
    Password: 'secret',
    nested: { Authorization: 'Bearer x', list: [{ cookie: 'sid=1' }] },
    connectionString: 'postgresql://u:p@h/db',
    safe: 'visible',
  });
  const record = JSON.parse(lines[0]);
  assert.equal(record.Password, '[REDACTED]');
  assert.equal(record.nested.Authorization, '[REDACTED]');
  assert.equal(record.nested.list[0].cookie, '[REDACTED]');
  assert.equal(record.connectionString, '[REDACTED]');
  assert.equal(record.safe, 'visible');
  assert.doesNotMatch(lines[0], /secret|Bearer|sid=1|postgresql:/);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const { lines, logger } = capture();
  const ticks = [100, 104.24];
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'req-1',
    clock: () => ticks.shift(),
  });
  const headers = {};
  const res = Object.assign(new EventEmitter(), {
    statusCode: 200,
    set(name, value) {
      headers[name] = value;
    },
  });
  let called = false;
  middleware({ method: 'GET', originalUrl: '/api/tasks?q=secret' }, res, () => {
    called = true;
  });
  assert.equal(called, true);
  assert.equal(headers['X-Request-Id'], 'req-1');
  res.emit('finish');
  const record = JSON.parse(lines[0]);
  assert.equal(record.event, 'http_request');
  assert.equal(record.requestId, 'req-1');
  assert.equal(record.method, 'GET');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 200);
  assert.equal(record.durationMs, 4.2);
  assert.doesNotMatch(lines[0], /secret/);
});
