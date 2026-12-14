export function createShutdown({ server, pool, logger, timeoutMs = 10_000 } = {}) {
  let running;

  async function close() {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
      server.closeIdleConnections?.();
    });
    await pool.end();
  }

  return function shutdown(signal) {
    if (running) {
      return running;
    }
    logger.info('shutdown_started', { signal });
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Превышено время завершения работы.')), timeoutMs);
    });
    running = Promise.race([close(), timeout])
      .then(() => {
        logger.info('shutdown_completed', { signal });
      })
      .catch((error) => {
        logger.error('shutdown_failed', { signal, message: error.message });
        throw error;
      })
      .finally(() => clearTimeout(timer));
    return running;
  };
}
