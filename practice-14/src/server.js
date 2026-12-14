import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

const bootstrapLogger = createLogger({ level: 'error' });
let pool;

try {
  const config = readConfig();
  const logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString, {
    onError: (error) => logger.error('database_pool_error', { message: error.message }),
  });
  const store = createPostgresStore(pool);
  await store.ping();

  const server = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    logger,
    releaseVersion: config.releaseVersion,
  }).listen(config.port, config.host, () => {
    logger.info('server_started', {
      host: config.host,
      port: config.port,
      environment: config.environment,
      version: config.releaseVersion,
    });
  });

  server.on('error', (error) => {
    logger.error('server_error', {
      code: error.code,
      message: error.code === 'EADDRINUSE' ? `Порт ${config.port} занят.` : error.message,
    });
    process.exitCode = 1;
  });

  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal).then(
        () => {
          process.exitCode = 0;
        },
        () => {
          process.exitCode = 1;
        },
      );
    });
  }
} catch (error) {
  bootstrapLogger.error('startup_failed', { message: error.message });
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
