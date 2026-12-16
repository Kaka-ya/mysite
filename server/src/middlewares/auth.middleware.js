const jwt = require('jsonwebtoken');
const cacheManager = require('../config/redis');

/**
 * 1. 驗證 JWT Token 中介軟體
 * 支援 Token 黑名單即時吊銷檢查與上下文掛載
 */
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      errorCode: 'UNAUTHORIZED_NO_TOKEN',
      message: '未提供授權憑證，請先登入系統',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 檢查 Token 是否存在於黑名單 (例如人員離職、修改密碼、主動登出)
    if (decoded.jti) {
      const isBlacklisted = await cacheManager.get(`blacklist:jti:${decoded.jti}`);
      if (isBlacklisted) {
        return res.status(401).json({
          success: false,
          errorCode: 'TOKEN_REVOKED',
          message: '此憑證已被主動廢止或登出，請重新登入',
        });
      }
    }

    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        errorCode: 'TOKEN_EXPIRED',
        message: '憑證已過期，請重新登入或刷新 Token',
      });
    }

    return res.status(403).json({
      success: false,
      errorCode: 'INVALID_TOKEN',
      message: '憑證無效或損毀',
      error: error.message,
    });
  }
};

/**
 * 2. 可選 JWT 驗證中介軟體 (Optional Auth Middleware)
 * 適用於公開端點：
 * - 若請求帶有有效 JWT，解析並掛載 req.user 與 req.isAdmin 旗標
 * - 若未帶 Token、Token 無效、過期或已吊銷，不回傳 401，直接視為一般訪客放行
 */
const optionalAuthenticateToken = async (req, res, next) => {
  req.user = null;
  req.isAdmin = false;

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 若 Token 已在黑名單中，視為一般訪客，不拋出 401
    if (decoded.jti) {
      const isBlacklisted = await cacheManager.get(`blacklist:jti:${decoded.jti}`);
      if (isBlacklisted) {
        return next();
      }
    }

    req.user = decoded;
    req.isAdmin = decoded.role === 'ADMIN' || decoded.role === 'AGENT';
  } catch (error) {
    req.user = null;
    req.isAdmin = false;
  }

  return next();
};

/**
 * 3. RBAC 角色存取授權中介軟體
 * @param {...string} allowedRoles - 允許存取的角色清單
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        success: false,
        errorCode: 'ROLE_UNIDENTIFIED',
        message: '拒絕存取：未識別使用者角色',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        errorCode: 'FORBIDDEN_INSUFFICIENT_ROLE',
        message: `權限不足：此操作需要 [${allowedRoles.join(', ')}] 權限，目前角色為 [${req.user.role}]`,
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  optionalAuthenticateToken,
  authorizeRoles,
};
