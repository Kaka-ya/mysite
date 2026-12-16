const express = require('express');
const router = express.Router();
const { register, login, getProfile, seedDefaultAccounts } = require('../controllers/auth.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

// 公開路由
router.post('/register', register);
router.post('/login', login);
router.post('/seed', seedDefaultAccounts); // 方便快速建立測試帳號

// 受保護路由
router.get('/me', authenticateToken, getProfile);

module.exports = router;

