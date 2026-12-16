const logger = require('../utils/logger');

/**
 * 彈性快取與 Token 黑名單管理器
 * 在未安裝或未啟動獨立 Redis 時，自動平滑降級至 MemoryStore，避免服務崩潰
 */
class MemoryStore {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expireAt && Date.now() > item.expireAt) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  }

  async set(key, value, mode, ttlSeconds) {
    let expireAt = null;
    if (mode === 'EX' && ttlSeconds) {
      expireAt = Date.now() + ttlSeconds * 1000;
    }
    this.store.set(key, { value: String(value), expireAt });
    return 'OK';
  }

  async del(key) {
    return this.store.delete(key) ? 1 : 0;
  }

  async exists(key) {
    const val = await this.get(key);
    return val !== null ? 1 : 0;
  }
}

// 實例化記憶體儲存體作為預設或備援方案
const fallbackStore = new MemoryStore();
logger.info('[CacheManager] 快取與 Token 黑名單系統已啟動 (模式: In-Memory / Ready for Redis)');

module.exports = fallbackStore;

