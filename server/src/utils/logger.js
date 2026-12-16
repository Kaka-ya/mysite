/**
 * 結構化日誌工具 (Structured Logger)
 * 支援 JSON 格式輸出、日誌級別、時間戳記與全域 Request-ID 鏈路追蹤
 */
const LogLevel = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

const currentLevel = process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG;

function formatLog(level, message, meta = {}) {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    pid: process.pid,
    message,
    ...meta,
  });
}

const logger = {
  debug(message, meta) {
    if (currentLevel <= LogLevel.DEBUG) {
      console.debug(formatLog('DEBUG', message, meta));
    }
  },

  info(message, meta) {
    if (currentLevel <= LogLevel.INFO) {
      console.log(formatLog('INFO', message, meta));
    }
  },

  warn(message, meta) {
    if (currentLevel <= LogLevel.WARN) {
      console.warn(formatLog('WARN', message, meta));
    }
  },

  error(message, meta) {
    if (currentLevel <= LogLevel.ERROR) {
      console.error(formatLog('ERROR', message, meta));
    }
  },
};

module.exports = logger;

