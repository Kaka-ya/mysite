const prisma = require('../config/prisma');
const logger = require('../utils/logger');

/**
 * 08:00 突發尖峰報修削峰隊列服務
 * 透過異步工作調度平滑寫入 MySQL，避免同時大量事務打滿連線池
 */
class TicketQueueService {
  constructor() {
    this.queue = [];
    this.isProcessing = false;
    this.concurrencyLimit = 5; // 同時執行之 DB 寫入並發數
    this.activeWorkers = 0;
  }

  /**
   * 推入排隊任務
   */
  async enqueue(ticketData) {
    return new Promise((resolve, reject) => {
      this.queue.push({
        data: ticketData,
        resolve,
        reject,
        enqueuedAt: Date.now(),
      });
      logger.info(`[Queue] 工單已排入非同步寫入隊列，目前排隊長度: ${this.queue.length}`);
      this.processNext();
    });
  }

  async processNext() {
    if (this.queue.length === 0 || this.activeWorkers >= this.concurrencyLimit) {
      return;
    }

    this.activeWorkers++;
    const task = this.queue.shift();

    try {
      // 執行平滑落庫
      const ticket = await prisma.ticket.create({
        data: task.data,
        include: {
          creator: { select: { id: true, name: true, email: true, department: true } },
        },
      });

      logger.info(`[Queue] 隊列任務處理完成，工單 #${ticket.id} 已成功落庫`);
      task.resolve(ticket);
    } catch (error) {
      logger.error(`[Queue] 隊列任務落庫失敗: ${error.message}`);
      task.reject(error);
    } finally {
      this.activeWorkers--;
      // 繼續調度下一個排隊任務
      this.processNext();
    }
  }

  getQueueLength() {
    return this.queue.length;
  }
}

module.exports = new TicketQueueService();

