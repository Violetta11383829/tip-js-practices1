import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function setup({ serverClose = (callback) => callback() } = {}) {
  const events = [];
  const server = { close: (callback) => (events.push('server.close'), serverClose(callback)) };
  const pool = { end: async () => void events.push('pool.end') };
  const logs = [];
  const logger = {
    info: (event, fields) => logs.push({ level: 'info', event, ...fields }),
    error: (event, fields) => logs.push({ level: 'error', event, ...fields }),
  };
  return { events, logs, server, pool, logger };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const { events, logs, server, pool, logger } = setup();
  await createShutdown({ server, pool, logger, timeoutMs: 500 })('SIGTERM');
  assert.deepEqual(events, ['server.close', 'pool.end']);
  assert.deepEqual(
    logs.map((log) => log.event),
    ['shutdown_started', 'shutdown_completed'],
  );
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  const { events, server, pool, logger } = setup();
  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 500 });
  const first = shutdown('SIGINT');
  const second = shutdown('SIGTERM');
  assert.equal(first, second);
  await first;
  assert.deepEqual(events, ['server.close', 'pool.end']);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const { logs, server, pool, logger } = setup({ serverClose: () => {} });
  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 20 });
  await assert.rejects(() => shutdown('SIGTERM'), /время завершения/);
  assert.equal(logs.at(-1).event, 'shutdown_failed');
});
