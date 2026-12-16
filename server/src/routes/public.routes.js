const express = require('express');
const router = express.Router();
const {
  getPublicRepairs,
  getPublicRepairById,
  getPublicAssets,
  getPublicAssetByTag,
  createPublicTicket,
} = require('../controllers/public.controller');
const { optionalAuthenticateToken } = require('../middlewares/auth.middleware');

// =========================================================================
// 一般使用者端公開 API 路由 (不需要登入即可存取)
// =========================================================================

// 1. 查看最近一個月內的維修情況 (套用可選 JWT 驗證：管理員可見聯絡人個資，一般訪客完全隱藏)
router.get('/repairs', optionalAuthenticateToken, getPublicRepairs);

// 1-2. 查看單筆公開維修工單詳情 (套用可選 JWT 驗證：管理員可見聯絡人個資，一般訪客完全隱藏)
router.get('/repairs/:id', optionalAuthenticateToken, getPublicRepairById);

// 2. 取得公開可報修之設備清單
router.get('/assets', getPublicAssets);

// 3. 透過 QR Code 標籤取得特定設備資料
router.get('/assets/tag/:tag', getPublicAssetByTag);

// 4. 一般使用者提交報修工單 (QR Code 掃碼報修 & 一般手動報修通用)
router.post('/tickets', createPublicTicket);

module.exports = router;

