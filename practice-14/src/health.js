import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion = '0.0.0-local' } = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health router требуется хранилище с методом ping.');
  }
  const router = Router({ caseSensitive: true });

  // Liveness: процесс принимает HTTP-запросы. К PostgreSQL не обращается.
  router.get('/live', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Readiness: можно ли направлять прикладные запросы (проверяется БД).
  router.get('/ready', async (req, res) => {
    let ready;
    try {
      ready = (await store.ping()) === true;
    } catch {
      ready = false;
    }
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      version: releaseVersion,
    });
  });

  for (const path of ['/live', '/ready']) {
    router.all(path, (req, res) => {
      res
        .set('Allow', 'GET, HEAD, OPTIONS')
        .status(405)
        .json({
          error: { code: 'METHOD_NOT_ALLOWED', message: 'Метод не поддерживается.' },
        });
    });
  }
  return router;
}
