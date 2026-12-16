const express = require('express');
const router = express.Router();
const {
  getAssets,
  createAsset,
  updateAsset,
  deleteAsset,
  seedDemoAssets,
  getAllTicketsAdmin,
  deleteTicketAdmin,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  getMaintenanceHistory,
  getTechniciansWithWorkload,
  updateUserRole,
  getAdminAnalytics,
} = require('../controllers/admin.controller');
const { assignTicket, updateTicketStatus, addTicketNote } = require('../controllers/ticket.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

// =========================================================================
// 核心權限防護：所有後台管理端點均需驗證 JWT，且限 ADMIN 或 AGENT 身分存取
// 一般使用者 (USER) 嚴格禁止進入後台
// =========================================================================
router.use(authenticateToken);
router.use(authorizeRoles('ADMIN', 'AGENT'));

// =========================================================================
// 1. 後台首頁 / 儀表板 (Dashboard)
// =========================================================================
router.get('/analytics', getAdminAnalytics);

// =========================================================================
// 2. 設備管理 (Asset Management)
// =========================================================================
router.get('/assets', getAssets);
router.post('/assets', createAsset);
router.patch('/assets/:id', updateAsset);
router.delete('/assets/:id', authorizeRoles('ADMIN'), deleteAsset);
router.post('/assets/seed', authorizeRoles('ADMIN'), seedDemoAssets);

// =========================================================================
// 3. 維修工單管理 (Ticket Operations)
// =========================================================================
router.get('/tickets', getAllTicketsAdmin);
router.patch('/tickets/:id/assign', assignTicket);
router.patch('/tickets/:id/status', updateTicketStatus);
router.post('/tickets/:id/notes', addTicketNote);
router.delete('/tickets/:id', authorizeRoles('ADMIN'), deleteTicketAdmin);

// =========================================================================
// 4. 維修紀錄管理 (Maintenance History)
// =========================================================================
router.get('/history', getMaintenanceHistory);

// =========================================================================
// 5. 管理人員管理 (Admin & Staff Management - 限 ADMIN 角色)
// =========================================================================
router.get('/users', authorizeRoles('ADMIN'), getAllUsers);
router.post('/users', authorizeRoles('ADMIN'), createUser);
router.patch('/users/:id', authorizeRoles('ADMIN'), updateUser);
router.delete('/users/:id', authorizeRoles('ADMIN'), deleteUser);
router.patch('/users/:id/role', authorizeRoles('ADMIN'), updateUserRole);

// =========================================================================
// 6. 維修團隊與即時工作負載管理
// =========================================================================
router.get('/technicians', getTechniciansWithWorkload);

module.exports = router;
