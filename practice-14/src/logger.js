import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const SECRET_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SECRET_KEYS.has(key.toLowerCase()) ? '[REDACTED]' : redact(item),
      ]),
    );
  }
  return value;
}

export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(line),
  clock = () => new Date(),
} = {}) {
  if (!Object.hasOwn(LEVELS, level)) {
    throw new RangeError('Неизвестный уровень логирования.');
  }
  const threshold = LEVELS[level];

  function write(name, event, fields = {}) {
    if (LEVELS[name] < threshold) {
      return;
    }
    const record = { timestamp: clock().toISOString(), level: name, event, ...redact(fields) };
    output(`${JSON.stringify(record)}\n`);
  }

  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
} = {}) {
  if (!logger) {
    throw new TypeError('Для requestLogger требуется logger.');
  }
  return (req, res, next) => {
    const requestId = createRequestId();
    const startedAt = clock();
    res.set('X-Request-Id', requestId);
    res.once('finish', () => {
      const durationMs = Math.round((clock() - startedAt) * 10) / 10;
      logger.info('http_request', {
        requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        durationMs,
      });
    });
    next();
  };
}
