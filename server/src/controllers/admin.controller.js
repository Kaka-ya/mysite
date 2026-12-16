const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');

/**
 * =========================================================================
 * 系統管理員專屬後台控制器 (Admin Dashboard Controller)
 * 嚴格限制僅角色為 'ADMIN' 之管理人員可調用所有端點
 * =========================================================================
 */

// =========================================================================
// 1. 設備管理 (Asset Management)
// =========================================================================

/**
 * 查詢所有設備資產 (支援教室、狀態過濾)
 */
const getAssets = async (req, res, next) => {
  try {
    const { classroom, status, search } = req.query;
    const filter = {};

    if (classroom) filter.classroom = classroom;
    if (status) filter.status = status;
    if (search) {
      filter.OR = [
        { assetTag: { contains: search } },
        { name: { contains: search } },
        { seatNumber: { contains: search } },
        { classroom: { contains: search } },
      ];
    }

    const assets = await prisma.asset.findMany({
      where: filter,
      orderBy: [{ classroom: 'asc' }, { seatNumber: 'asc' }],
      include: {
        _count: {
          select: {
            tickets: {
              where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
            },
          },
        },
      },
    });

    res.json({
      success: true,
      count: assets.length,
      assets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 新增設備資產
 */
const createAsset = async (req, res, next) => {
  try {
    const { assetTag, name, classroom, seatNumber, ipAddress, status, specInfo } = req.body;

    if (!assetTag || !name || !classroom || !seatNumber) {
      return res.status(400).json({
        success: false,
        message: '請填寫必填欄位 (財產標籤、設備名稱、所在教室、機位編號)',
      });
    }

    const existing = await prisma.asset.findUnique({ where: { assetTag } });
    if (existing) {
      return res.status(409).json({ success: false, message: '該財產標籤 (Asset Tag) 已存在' });
    }

    const asset = await prisma.asset.create({
      data: {
        assetTag: assetTag.trim(),
        name: name.trim(),
        classroom: classroom.trim(),
        seatNumber: seatNumber.trim(),
        ipAddress: ipAddress ? ipAddress.trim() : null,
        status: status || 'NORMAL',
        specInfo: specInfo ? specInfo.trim() : null,
      },
    });

    logger.info(`[Admin] 管理員 #${req.user.id} 建立了新設備: ${asset.assetTag} (${asset.classroom})`);

    res.status(201).json({
      success: true,
      message: '設備資產已建立',
      asset,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 更新設備資產狀態或規格
 */
const updateAsset = async (req, res, next) => {
  try {
    const assetId = parseInt(req.params.id, 10);
    const { status, name, classroom, seatNumber, ipAddress, specInfo, assetTag } = req.body;

    const dataToUpdate = {};
    if (assetTag) dataToUpdate.assetTag = assetTag.trim();
    if (status) dataToUpdate.status = status; // NORMAL | FAULTY | MAINTENANCE
    if (name) dataToUpdate.name = name.trim();
    if (classroom) dataToUpdate.classroom = classroom.trim();
    if (seatNumber) dataToUpdate.seatNumber = seatNumber.trim();
    if (ipAddress !== undefined) dataToUpdate.ipAddress = ipAddress ? ipAddress.trim() : null;
    if (specInfo !== undefined) dataToUpdate.specInfo = specInfo ? specInfo.trim() : null;

    const updated = await prisma.asset.update({
      where: { id: assetId },
      data: dataToUpdate,
    });

    res.json({
      success: true,
      message: `設備 [${updated.assetTag}] 已更新`,
      asset: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 刪除 / 報廢設備資產
 */
const deleteAsset = async (req, res, next) => {
  try {
    const assetId = parseInt(req.params.id, 10);

    await prisma.asset.delete({
      where: { id: assetId },
    });

    res.json({
      success: true,
      message: '設備資產已刪除/報廢',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 批次初始化示範電腦教室機台 (種子資料輔助)
 */
const seedDemoAssets = async (req, res, next) => {
  try {
    const defaultAssets = [
      { assetTag: 'PC-302-01', name: '教學主機', classroom: '電資大樓 302', seatNumber: '01 號機', ipAddress: '192.168.30.1', status: 'NORMAL', specInfo: 'i7-13700 / 32G / RTX 4060' },
      { assetTag: 'PC-302-15', name: '教學主機', classroom: '電資大樓 302', seatNumber: '15 號機', ipAddress: '192.168.30.15', status: 'FAULTY', specInfo: 'i7-13700 / 32G / RTX 4060' },
      { assetTag: 'PC-302-28', name: '教學主機', classroom: '電資大樓 302', seatNumber: '28 號機', ipAddress: '192.168.30.28', status: 'NORMAL', specInfo: 'i7-13700 / 32G / RTX 4060' },
      { assetTag: 'PC-401-08', name: 'AI實驗機台', classroom: '工程一館 401', seatNumber: '08 號機', ipAddress: '192.168.40.8', status: 'NORMAL', specInfo: 'i9-14900K / 64G / RTX 4090' },
      { assetTag: 'PC-401-12', name: 'AI實驗機台', classroom: '工程一館 401', seatNumber: '12 號機', ipAddress: '192.168.40.12', status: 'MAINTENANCE', specInfo: 'i9-14900K / 64G / RTX 4090' },
      { assetTag: 'PC-LIB-03', name: '圖書館查詢機', classroom: '圖資大樓 1F 檢索區', seatNumber: '檢索-03', ipAddress: '192.168.10.3', status: 'NORMAL', specInfo: 'i5-12400 / 16G / 內建顯卡' },
    ];

    for (const a of defaultAssets) {
      await prisma.asset.upsert({
        where: { assetTag: a.assetTag },
        update: {},
        create: a,
      });
    }

    res.json({
      success: true,
      message: '已成功生成示範電腦教室設備資料 (共 6 台機台)',
    });
  } catch (error) {
    next(error);
  }
};

// =========================================================================
// 2. 報修管理 (Ticket Operations & Dispatch)
// =========================================================================

/**
 * 查詢全校所有報修工單 (Admin 專用完整檢視)
 */
const getAllTicketsAdmin = async (req, res, next) => {
  try {
    const { status, priority, assigneeId, search } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assigneeId) filter.assigneeId = parseInt(assigneeId, 10);
    if (search) {
      filter.OR = [
        { title: { contains: search } },
        { location: { contains: search } },
        { creator: { name: { contains: search } } },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { id: true, name: true, email: true, department: true, phone: true } },
        assignee: { select: { id: true, name: true, email: true, phone: true } },
        asset: { select: { id: true, assetTag: true, name: true, classroom: true, seatNumber: true, status: true } },
        _count: { select: { notes: true } },
      },
    });

    res.json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 管理員刪除工單 (清理無效或惡作劇工單)
 */
const deleteTicketAdmin = async (req, res, next) => {
  try {
    const ticketId = parseInt(req.params.id, 10);

    await prisma.ticket.delete({
      where: { id: ticketId },
    });

    res.json({
      success: true,
      message: `工單 #${ticketId} 已刪除`,
    });
  } catch (error) {
    next(error);
  }
};

// =========================================================================
// 3. 補充功能 1：維修團隊人員與即時工作負載管理 (Technician Workload)
// =========================================================================

/**
 * 查詢維修工程師名單與其待處理/進行中之工單負載
 */
const getTechniciansWithWorkload = async (req, res, next) => {
  try {
    // 找出所有角色為 AGENT 或 ADMIN 的工程師
    const technicians = await prisma.user.findMany({
      where: {
        role: { in: ['AGENT', 'ADMIN'] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        phone: true,
        role: true,
        createdAt: true,
        ticketsAssigned: {
          select: {
            id: true,
            status: true,
            priority: true,
          },
        },
      },
    });

    // 計算每位工程師的工作負載統計
    const result = technicians.map((tech) => {
      const activeTickets = tech.ticketsAssigned.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'OPEN').length;
      const inProgressCount = tech.ticketsAssigned.filter((t) => t.status === 'IN_PROGRESS').length;
      const resolvedCount = tech.ticketsAssigned.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

      return {
        id: tech.id,
        name: tech.name,
        email: tech.email,
        department: tech.department,
        phone: tech.phone,
        role: tech.role,
        workload: {
          activeTotal: activeTickets,       // 當前需處理負載
          inProgress: inProgressCount,      // 正在維修中
          resolvedTotal: resolvedCount,     // 累計完工數
          isOverloaded: activeTickets >= 5, // 負載預警 (超過 5 件標記過載)
        },
      };
    });

    res.json({
      success: true,
      technicians: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 變更使用者權限角色 (例如將學生提升為維修技師 AGENT)
 */
const updateUserRole = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { role } = req.body;

    const validRoles = ['USER', 'AGENT', 'ADMIN'];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `角色無效，允許值為: ${validRoles.join(', ')}`,
      });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });

    logger.info(`[Admin] 管理員 #${req.user.id} 將使用者 #${userId} (${updated.name}) 權限調整為: ${role}`);

    res.json({
      success: true,
      message: `已將使用者 [${updated.name}] 角色變更為 [${role}]`,
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};

// =========================================================================
// 4. 補充功能 2：MTTR 平均修復時間與故障熱點深度分析 (Analytics & MTTR)
// =========================================================================

/**
 * 取得全校大盤統計與 MTTR 指標
 */
const getAdminAnalytics = async (req, res, next) => {
  try {
    // 1. 各狀態工單計數
    const [
      totalUsers,
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      totalAssets,
      faultyAssets,
      maintenanceAssets,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.ticket.count(),
      prisma.ticket.count({ where: { status: 'OPEN' } }),
      prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.ticket.count({ where: { status: 'RESOLVED' } }),
      prisma.ticket.count({ where: { status: 'CLOSED' } }),
      prisma.asset.count(),
      prisma.asset.count({ where: { status: 'FAULTY' } }),
      prisma.asset.count({ where: { status: 'MAINTENANCE' } }),
    ]);

    // 2. 計算設備妥善率 (Availability Rate)
    const normalAssets = totalAssets - faultyAssets - maintenanceAssets;
    const availabilityRate = totalAssets > 0 ? ((normalAssets / totalAssets) * 100).toFixed(1) : '100.0';

    // 3. 計算 MTTR (Mean Time To Repair - 平均修復時間)
    // 撈取已修復或結案的工單，計算 (updatedAt - createdAt) 的小時數
    const finishedTickets = await prisma.ticket.findMany({
      where: {
        status: { in: ['RESOLVED', 'CLOSED'] },
      },
      select: {
        createdAt: true,
        updatedAt: true,
      },
      take: 100, // 採樣近 100 筆完工單
    });

    let avgHours = 0;
    if (finishedTickets.length > 0) {
      const totalDurationHours = finishedTickets.reduce((acc, t) => {
        const diffHours = (new Date(t.updatedAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60);
        return acc + Math.max(diffHours, 0.1);
      }, 0);
      avgHours = (totalDurationHours / finishedTickets.length).toFixed(1);
    }

    // 4. 故障熱點地點統計 (Top 5 故障報修最多教室/地點，僅擷取前方教室名稱合併統計)
    const allTicketsLocations = await prisma.ticket.findMany({
      select: { location: true },
    });

    const extractClassroomName = (location) => {
      const trimmed = typeof location === 'string' ? location.trim() : '';
      if (!trimmed) return '未填寫';
      const classroom = trimmed.split(/[\s\-_]+/).filter(Boolean)[0];
      return classroom || '未填寫';
    };

    const locationCounts = new Map();
    for (const t of allTicketsLocations) {
      const classroom = extractClassroomName(t.location);
      locationCounts.set(classroom, (locationCounts.get(classroom) || 0) + 1);
    }

    const topLocations = Array.from(locationCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([location, count]) => ({ location, count }));

    // 5. 最近報修工單 (供首頁儀表板快速檢視)
    const recentTickets = await prisma.ticket.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        creator: { select: { id: true, name: true, department: true } },
        assignee: { select: { id: true, name: true } },
        asset: { select: { id: true, assetTag: true, name: true, classroom: true, seatNumber: true } },
      },
    });

    res.json({
      success: true,
      analytics: {
        summary: {
          totalUsers,
          totalTickets,
          openTickets,
          inProgressTickets,
          resolvedTickets,
          closedTickets,
          totalAssets,
          faultyAssets,
          maintenanceAssets,
          availabilityRate: `${availabilityRate}%`,
          mttrHours: avgHours > 0 ? `${avgHours} 小時` : '尚無足夠修復數據',
        },
        topBreakdownLocations: topLocations,
        recentTickets,
      },
    });
  } catch (error) {
    next(error);
  }
};

// =========================================================================
// 5. 管理人員管理 (Admin & Staff Management)
// =========================================================================

/**
 * 查詢所有使用者 / 管理人員清單
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (search && search.trim()) {
      const q = search.trim();
      filter.OR = [
        { name: { contains: q } },
        { email: { contains: q } },
        { department: { contains: q } },
      ];
    }

    const users = await prisma.user.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            ticketsCreated: true,
            ticketsAssigned: true,
          },
        },
      },
    });

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 新增管理人員 / 維修人員
 */
const createUser = async (req, res, next) => {
  try {
    const { email, password, name, department, phone, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: '請提供 Email、密碼與姓名' });
    }

    const existing = await prisma.user.findUnique({ where: { email: email.trim() } });
    if (existing) {
      return res.status(409).json({ success: false, message: '該 Email 帳號已存在' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        email: email.trim(),
        passwordHash,
        name: name.trim(),
        department: department ? department.trim() : null,
        phone: phone ? phone.trim() : null,
        role: role || 'AGENT',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        phone: true,
        createdAt: true,
      },
    });

    logger.info(`[Admin] 管理員 #${req.user.id} 建立了新帳號: ${user.email} (${user.role})`);

    res.status(201).json({
      success: true,
      message: '管理人員帳號已建立',
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 編輯管理人員 / 使用者資訊
 */
const updateUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { name, department, phone, role, password } = req.body;

    const dataToUpdate = {};
    if (name) dataToUpdate.name = name.trim();
    if (department !== undefined) dataToUpdate.department = department ? department.trim() : null;
    if (phone !== undefined) dataToUpdate.phone = phone ? phone.trim() : null;
    if (role) dataToUpdate.role = role;
    if (password && password.trim()) {
      const salt = await bcrypt.genSalt(10);
      dataToUpdate.passwordHash = await bcrypt.hash(password.trim(), salt);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        phone: true,
        updatedAt: true,
      },
    });

    res.json({
      success: true,
      message: `使用者 [${updated.name}] 資料已更新`,
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 刪除管理人員 / 使用者
 */
const deleteUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id, 10);

    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: '無法刪除目前登入的自身帳號' });
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    res.json({
      success: true,
      message: '使用者帳號已刪除',
    });
  } catch (error) {
    next(error);
  }
};

// =========================================================================
// 6. 維修紀錄管理 (Maintenance History)
// =========================================================================

/**
 * 查詢維修歷史紀錄 (支援設備、日期區間、維修狀態與關鍵字篩選)
 */
const getMaintenanceHistory = async (req, res, next) => {
  try {
    const { assetId, status, assigneeId, search, startDate, endDate } = req.query;
    const filter = {};

    if (status) {
      if (status === 'RESOLVED') {
        filter.status = { in: ['RESOLVED', 'CLOSED'] };
      } else {
        filter.status = status;
      }
    }

    if (assetId) {
      filter.assetId = parseInt(assetId, 10);
    }

    if (assigneeId) {
      filter.assigneeId = parseInt(assigneeId, 10);
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.lte = end;
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      filter.OR = [
        { title: { contains: q } },
        { location: { contains: q } },
        { description: { contains: q } },
        { asset: { assetTag: { contains: q } } },
        { asset: { name: { contains: q } } },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where: filter,
      orderBy: { updatedAt: 'desc' },
      include: {
        asset: true,
        assignee: { select: { id: true, name: true, email: true, phone: true } },
        creator: { select: { id: true, name: true, email: true, department: true, phone: true } },
        notes: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    res.json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // 設備管理
  getAssets,
  createAsset,
  updateAsset,
  deleteAsset,
  seedDemoAssets,

  // 報修工單管理
  getAllTicketsAdmin,
  deleteTicketAdmin,

  // 管理人員管理
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,

  // 維修紀錄管理
  getMaintenanceHistory,

  // 維修團隊與負載
  getTechniciansWithWorkload,
  updateUserRole,

  // 儀表板與大盤分析
  getAdminAnalytics,
};

