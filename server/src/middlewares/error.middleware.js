const logger = require('../utils/logger');

/**
 * 集中式全域錯誤處理中介軟體
 * 攔截所有 Controller 傳遞之例外，回傳標準化 JSON 錯誤結構
 */
const errorHandler = (err, req, res, next) => {
  const requestId = req.requestId || req.headers['x-request-id'] || 'N/A';
  let statusCode = err.statusCode || 500;
  let errorCode = err.errorCode || 'INTERNAL_SERVER_ERROR';
  let message = err.message || '系統內部繁忙，請稍後再試';

  // 攔截常見 Prisma ORM 錯誤碼並轉化為具備意義的 HTTP 回應
  if (err.code === 'P2002') {
    // 唯一鍵重複 (Unique constraint failed)
    statusCode = 409;
    errorCode = 'RESOURCE_ALREADY_EXISTS';
    message = '資料重複：該鍵值已存在於系統中';
  } else if (err.code === 'P2025') {
    // 記錄未找到 (Record to update not found)
    statusCode = 404;
    errorCode = 'RESOURCE_NOT_FOUND';
    message = '操作失敗：找不到目標資料記錄';
  }

  // 結構化日誌記錄
  logger.error(message, {
    requestId,
    url: req.originalUrl,
    method: req.method,
    statusCode,
    errorCode,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });

  return res.status(statusCode).json({
    success: false,
    requestId,
    errorCode,
    message: err.isOperational || process.env.NODE_ENV !== 'production' ? message : '系統內部伺服器繁忙，請稍後再試',
    timestamp: new Date().toISOString(),
  });
};

module.exports = {
  errorHandler,
};
