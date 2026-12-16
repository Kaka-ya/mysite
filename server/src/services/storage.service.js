const crypto = require('crypto');
const logger = require('../utils/logger');

/**
 * 物件存儲直傳服務 (Presigned URL 直傳架構)
 * 解決 Express 主進程被高並發圖片上傳卡死的 I/O 瓶頸
 */
class StorageService {
  /**
   * 生成檔案預簽名上傳資訊
   * @param {string} fileName - 原始檔案名稱
   * @param {string} mimeType - 檔案格式 (例如: image/jpeg, image/png)
   */
  async generatePresignedUploadUrl(fileName, mimeType) {
    const ext = fileName.split('.').pop() || 'jpg';
    const uniqueKey = `tickets/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

    const endpoint = process.env.S3_ENDPOINT || 'http://minio.school.internal:9000';
    const bucket = process.env.S3_BUCKET || 'campus-tickets';

    // 模擬或生成預簽名 PUT URL (生產環境對接 @aws-sdk/s3-request-presigner)
    const uploadUrl = `${endpoint}/${bucket}/${uniqueKey}?presignedToken=${crypto.randomBytes(16).toString('hex')}`;
    const publicUrl = `${endpoint}/${bucket}/${uniqueKey}`;

    logger.info(`[StorageService] 已簽發預簽名上傳憑證: Key=${uniqueKey}`);

    return {
      uploadUrl,
      fileKey: uniqueKey,
      publicUrl,
      expiresIn: 300, // 5 分鐘有效
    };
  }
}

module.exports = new StorageService();

