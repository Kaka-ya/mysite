const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

/**
 * 產生 JWT Token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * 註冊新使用者
 */
const register = async (req, res, next) => {
  try {
    const { email, password, name, department, phone, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: '請提供 Email、密碼與姓名' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: '該 Email 已被註冊' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 預設角色為 USER，除非註冊時指定合法的 AGENT 或 ADMIN (可視需求調整)
    const validRoles = ['USER', 'AGENT', 'ADMIN'];
    const userRole = role && validRoles.includes(role) ? role : 'USER';

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        department,
        phone,
        role: userRole,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        department: true,
        phone: true,
        createdAt: true,
      },
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: '註冊成功',
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 使用者登入
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: '請輸入 Email 與密碼' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ success: false, message: '帳號或密碼錯誤' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: '帳號或密碼錯誤' });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: '登入成功',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        department: user.department,
        phone: user.phone,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 取得目前登入者資訊
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        department: true,
        phone: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: '找不到該使用者' });
    }

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

/**
 * 快速初始化系統測試帳號 (種子資料輔助)
 */
const seedDefaultAccounts = async (req, res, next) => {
  try {
    const salt = await bcrypt.genSalt(10);
    const defaultPasswordHash = await bcrypt.hash('password123', salt);

    const testUsers = [
      {
        email: 'admin@school.edu.tw',
        name: '系統管理員',
        role: 'ADMIN',
        department: '計資中心',
        passwordHash: defaultPasswordHash,
      },
      {
        email: 'agent@school.edu.tw',
        name: '維修技師 (李工程師)',
        role: 'AGENT',
        department: '網路維運組',
        passwordHash: defaultPasswordHash,
      },
      {
        email: 'student@school.edu.tw',
        name: '陳同學',
        role: 'USER',
        department: '資工系二年級',
        passwordHash: defaultPasswordHash,
      },
    ];

    for (const u of testUsers) {
      await prisma.user.upsert({
        where: { email: u.email },
        update: {
          passwordHash: defaultPasswordHash,
          name: u.name,
          role: u.role,
          department: u.department,
        },
        create: u,
      });
    }

    res.json({
      success: true,
      message: '已建立預設測試帳號 (密碼皆為: password123)',
      accounts: [
        { email: 'admin@school.edu.tw', role: 'ADMIN' },
        { email: 'agent@school.edu.tw', role: 'AGENT' },
        { email: 'student@school.edu.tw', role: 'USER' },
      ],
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
  seedDefaultAccounts,
};

