const { PrismaClient } = require('@prisma/client');

// 保持單一 Prisma Client 實例，避免開發模式熱重載耗盡連線池
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

module.exports = prisma;

