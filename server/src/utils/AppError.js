/**
 * 企業級統一應用程式異常類別
 * 區分「可預期業務錯誤 (Operational Error)」與「未捕獲系統崩潰」
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errorCode = 'INTERNAL_SERVER_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true; // 標記為已知業務錯誤，非未處理之語法/底層異常

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

