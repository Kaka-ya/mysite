const prisma = require('../config/prisma');
const logger = require('./logger');

/**
 * 設定優雅停機 (Graceful Shutdown)
 * 當接收到 SIGINT 或 SIGTERM 信號時，確保處理中之事務排空再安全退出
 * @param {import('http').Server} server - Express HTTP 實例
 */
function setupGracefulShutdown(server) {
  let isShuttingDown = false;

  const handleShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    logger.info(`[Server] 接收到 ${signal} 信號，啟動安全停機程序...`);

    // 1. 停止接收新的 HTTP 請求
    server.close(async () => {
      logger.info('[HTTP] 既有請求已排空，已停止監聽端口。');

      try {
        // 2. 關閉 Prisma 資料庫連線池
        logger.info('[Prisma] 正在斷開 MySQL 連線池...');
        await prisma.$disconnect();

        logger.info('[Server] 系統已安全關閉，順利退出進程。');
        process.exit(0);
      } catch (err) {
        logger.error('[Server] 停機過程中釋放資源異常:', { error: err.message });
        process.exit(1);
      }
    });

    // 8 秒逾時保護：防止未關閉的連線卡住進程
    setTimeout(() => {
      logger.error('[Server] 優雅停機逾時 (8s)，強制終止進程。');
      process.exit(1);
    }, 8000).unref();
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

module.exports = setupGracefulShutdown;

