const prisma = require('../config/prisma');

/**
 * =========================================================================
 * 1. User (一般學生/教職員) 核心操作
 * =========================================================================
 */

/**
 * 建立報修工單 (User 權限)
 * 提報者填寫標題、故障描述、發生地點與緊急程度
 */
const createTicket = async (req, res, next) => {
  try {
    const { title, description, location, priority } = req.body;

    // 基本欄位驗證
    if (!title || !description || !location) {
      return res.status(400).json({
        success: false,
        message: '請填寫完整報修資訊 (標題、描述、地點為必填欄位)',
      });
    }

    // 建立新工單，自動綁定當前登入者 ID 為提報人 (creatorId)
    const ticket = await prisma.ticket.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        priority: priority || 'MEDIUM',
        status: 'OPEN',
        creatorId: req.user.id,
      },
      include: {
        creator: {
          select: { id: true, name: true, email: true, department: true },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: '報修工單建立成功',
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 查詢工單清單 (依據角色自動過濾 / Admin 查詢全部)
 * - User: 嚴格限定僅能取得自己提交的報修單 (creatorId = req.user.id)
 * - Agent: 預設查詢指派給自己的工單，亦可檢視全部待分派單
 * - Admin: 查詢全校所有工單，支援 status、priority 條件篩選
 */
const getTickets = async (req, res, next) => {
  try {
    const { status, priority, assigneeId } = req.query;
    const filter = {};

    // 依照角色進行存取控制
    if (req.user.role === 'USER') {
      // 一般使用者只能查看自己提交的工單
      filter.creatorId = req.user.id;
    } else if (req.user.role === 'AGENT') {
      // 維修人員若指定了查詢指派給自己的工單
      if (req.query.assignedOnly === 'true') {
        filter.assigneeId = req.user.id;
      }
    }

    // Admin 或 Agent 可自由依狀態與優先權篩選
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assigneeId && req.user.role === 'ADMIN') {
      filter.assigneeId = parseInt(assigneeId, 10);
    }

    const tickets = await prisma.ticket.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { id: true, name: true, email: true, department: true } },
        assignee: { select: { id: true, name: true, email: true } },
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
 * 取得單一工單詳細資料 (含備註與權限控管)
 * - User: 只能查看自己的工單，且系統自動過濾內部處理筆記 (isInternal = false)
 * - Agent / Admin: 可檢視完整工單及技術人員專用內部備註
 */
const getTicketById = async (req, res, next) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ success: false, message: '工單 ID 格式不正確' });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        creator: { select: { id: true, name: true, email: true, phone: true, department: true } },
        assignee: { select: { id: true, name: true, email: true, phone: true } },
        notes: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: '找不到該工單' });
    }

    // User 權限檢查：禁止跨權限查看他人提交的工單
    if (req.user.role === 'USER' && ticket.creatorId !== req.user.id) {
      return res.status(403).json({ success: false, message: '權限不足：您僅能查看自己提交的工單' });
    }

    // 若當前角色為一般 User，隱藏內部處理備註 (資訊隔離)
    if (req.user.role === 'USER') {
      ticket.notes = ticket.notes.filter((note) => !note.isInternal);
    }

    res.json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * =========================================================================
 * 2. Agent (維修工程師) 核心操作
 * =========================================================================
 */

/**
 * 查詢指派給自己的工單 (Agent 權限)
 */
const getAssignedTickets = async (req, res, next) => {
  try {
    const tickets = await prisma.ticket.findMany({
      where: { assigneeId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { id: true, name: true, email: true, phone: true, department: true } },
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
 * 更新工單狀態 (Agent / Admin 權限)
 * 允許更新狀態為: OPEN, IN_PROGRESS, RESOLVED, CLOSED
 */
const updateTicketStatus = async (req, res, next) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    const { status } = req.body;

    const validStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `無效的工單狀態。允許值為: ${validStatuses.join(', ')}`,
      });
    }

    // 檢查工單是否存在
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ success: false, message: '找不到該工單' });
    }

    // 若角色為維修人員 (Agent)，可選限制只能更新指派給自己的工單
    if (req.user.role === 'AGENT' && ticket.assigneeId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '權限不足：您只能更新指派給自己的工單狀態',
      });
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    res.json({
      success: true,
      message: `工單狀態已更新為 [${status}]`,
      ticket: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 在工單下新增內部處理筆記 / 溝通備註 (Agent / Admin / User 權限)
 * - Agent / Admin: 可標註 isInternal = true (作為維修內部技術筆記，一般學生看不到)
 * - User: 只能新增公開溝通紀錄
 */
const addTicketNote = async (req, res, next) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    const { content, isInternal } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: '請填寫筆記內容' });
    }

    // 確認工單存在
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ success: false, message: '找不到該工單' });
    }

    // 只有 Agent 與 Admin 具備標記內部筆記的權限
    const isStaff = req.user.role === 'AGENT' || req.user.role === 'ADMIN';
    const noteIsInternal = isStaff ? Boolean(isInternal) : false;

    const note = await prisma.note.create({
      data: {
        content: content.trim(),
        isInternal: noteIsInternal,
        ticketId,
        authorId: req.user.id,
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
      },
    });

    res.status(201).json({
      success: true,
      message: noteIsInternal ? '已新增內部技術處理筆記' : '已新增溝通回覆',
      note,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * =========================================================================
 * 3. Admin (系統管理員) 核心操作
 * =========================================================================
 */

/**
 * 將工單指派 (Assign) 給特定的 Agent (Admin 權限)
 */
const assignTicket = async (req, res, next) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    const { assigneeId } = req.body;

    if (!assigneeId) {
      return res.status(400).json({ success: false, message: '請指定欲指派的維修人員 (assigneeId)' });
    }

    const agentUser = await prisma.user.findUnique({
      where: { id: parseInt(assigneeId, 10) },
    });

    if (!agentUser) {
      return res.status(404).json({ success: false, message: '指定的維修人員不存在' });
    }

    // 確保被指派者為 AGENT 或 ADMIN 角色
    if (agentUser.role !== 'AGENT' && agentUser.role !== 'ADMIN') {
      return res.status(400).json({
        success: false,
        message: '無法指派：該使用者非維修人員角色 (Role: ' + agentUser.role + ')',
      });
    }

    // 檢查工單是否存在
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ success: false, message: '找不到該工單' });
    }

    // 更新工單之指派工程師，若目前仍為 OPEN 則自動轉為 IN_PROGRESS
    const nextStatus = ticket.status === 'OPEN' ? 'IN_PROGRESS' : ticket.status;

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        assigneeId: agentUser.id,
        status: nextStatus,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    res.json({
      success: true,
      message: `已成功將工單 #${ticketId} 指派給 [${agentUser.name}]`,
      ticket: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 管理員面板報表統計數據 (Admin 權限)
 */
const getAdminStats = async (req, res, next) => {
  try {
    const [totalUsers, totalTickets, openTickets, inProgressTickets, resolvedTickets, closedTickets] =
      await Promise.all([
        prisma.user.count(),
        prisma.ticket.count(),
        prisma.ticket.count({ where: { status: 'OPEN' } }),
        prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
        prisma.ticket.count({ where: { status: 'RESOLVED' } }),
        prisma.ticket.count({ where: { status: 'CLOSED' } }),
      ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  getAssignedTickets,
  updateTicketStatus,
  assignTicket,
  addTicketNote,
  getAdminStats,
};
