const express = require('express');
const router = express.Router();
const {
  createTicket,
  getTickets,
  getAssignedTickets,
  getTicketById,
  updateTicketStatus,
  assignTicket,
  addTicketNote,
  getAdminStats,
} = require('../controllers/ticket.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

// 全域掛載 JWT 身份驗證中介軟體 (所有工單端點皆需先登入)
router.use(authenticateToken);

// =========================================================================
// 1. User 權限 (一般學生 / 提報者)
// =========================================================================
// 建立報修單 (允許一般使用者及管理員提交)
router.post('/', authorizeRoles('USER', 'ADMIN'), createTicket);

// 查詢工單清單 (控制器內部自動依 RBAC 進行隔離：User 僅能取得自己提交的單據；Admin 可查全校)
router.get('/', getTickets);

// =========================================================================
// 2. Agent 權限 (維修人員) 與 Admin 共用
// =========================================================================
// 維修人員查詢指派給自己的工單清單
router.get('/assigned/me', authorizeRoles('AGENT', 'ADMIN'), getAssignedTickets);

// 維修人員/管理員更新工單狀態 (OPEN / IN_PROGRESS / RESOLVED / CLOSED)
router.patch('/:id/status', authorizeRoles('AGENT', 'ADMIN'), updateTicketStatus);

// 新增工單處理筆記 (包含內部技術備註 isInternal)
router.post('/:id/notes', authorizeRoles('USER', 'AGENT', 'ADMIN'), addTicketNote);

// =========================================================================
// 3. Admin 權限 (系統管理員)
// =========================================================================
// 將工單指派給指定的維修工程師
router.patch('/:id/assign', authorizeRoles('ADMIN'), assignTicket);

// 查詢系統全校工單概況統計
router.get('/admin/stats', authorizeRoles('ADMIN'), getAdminStats);

// =========================================================================
// 4. 單一工單詳細資料
// =========================================================================
// 注意：動態參數路由放在最後，避免與上述靜態子路徑衝突
router.get('/:id', getTicketById);

module.exports = router;
