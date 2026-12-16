const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');

const DEFAULT_GUEST_EMAIL = 'guest.reporter@school.edu.tw';

/**
 * =========================================================================
 * 一般使用者端公開 API 控制器 (Public Controller - 不需要登入)
 * =========================================================================
 */

/**
 * 從工單 description 中解析聯絡人資訊（供已登入管理員讀取結構化欄位）
 */
const extractContactFromDescription = (rawDescription) => {
  const description = rawDescription || '';
  const contact = { name: null, phone: null, email: null };

  const match = description.match(/【聯絡人資訊】(?:[ \t]*\r?\n)?([\s\S]*?)(?=(?:[ \t]*\r?\n)+[ \t]*【故障照片】|$)/);
  if (!match) {
    return contact;
  }

  const parts = match[1]
    .split(/\||\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    const nameMatch = part.match(/^(?:報修人|聯絡人)[：:]\s*(.+)$/);
    if (nameMatch && !contact.name) {
      contact.name = nameMatch[1].trim();
      continue;
    }
    const phoneMatch = part.match(/^(?:聯絡電話|電話)[：:]\s*(.+)$/);
    if (phoneMatch && !contact.phone) {
      contact.phone = phoneMatch[1].trim();
      continue;
    }
    const emailMatch = part.match(/^(?:電子信箱|信箱|Email)[：:]\s*(.+)$/i);
    if (emailMatch && !contact.email) {
      contact.email = emailMatch[1].trim();
    }
  }

  return contact;
};

/**
 * 清洗一般使用者可見之故障狀況詳述：
 * 使用正則移除【聯絡人資訊】及其後方所有聯絡人內容（含換行與空白），避免 F12 看到原始個資
 */
const stripContactInfoFromDescription = (rawDescription) => {
  if (!rawDescription) return '';

  return rawDescription
    // 若【聯絡人資訊】後方另有【故障照片】區塊，僅移除聯絡人區塊並保留故障照片
    .replace(/(?:[ \t]*\r?\n)*[ \t]*【聯絡人資訊】[\s\S]*?(?=(?:[ \t]*\r?\n)+[ \t]*【故障照片】)/g, '')
    // 移除【聯絡人資訊】及其後方所有聯絡人內容（含換行與空白）
    .replace(/(?:[ \t]*\r?\n)*[ \t]*【聯絡人資訊】[\s\S]*$/g, '')
    // 收斂多餘連續空行並去除頭尾空白換行
    .replace(/(?:\r?\n){3,}/g, '\n\n')
    .trim();
};

/**
 * 依據請求者是否為已登入管理員，組裝公開端報修單回應資料
 * - 一般訪客 / 一般使用者：完全移除獨立聯絡人欄位，並清洗 description 內的【聯絡人資訊】段落
 * - 已登入管理員 (ADMIN / AGENT)：保留完整原始 description 文字，並附帶結構化聯絡人資訊
 */
const formatPublicTicket = (ticket, isAdmin) => {
  const rawDescription = ticket.description || '';

  const baseTicket = {
    id: ticket.id,
    title: ticket.title,
    // 一般使用者：清洗移除【聯絡人資訊】；管理員：保留完整原始文字
    description: isAdmin ? rawDescription.trim() : stripContactInfoFromDescription(rawDescription),
    location: ticket.location,
    status: ticket.status,
    priority: ticket.priority,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    asset: ticket.asset,
    assignee: ticket.assignee,
    notes: ticket.notes,
  };

  if (!isAdmin) {
    return baseTicket;
  }

  const contact = extractContactFromDescription(rawDescription);
  const isRealCreator = ticket.creator && ticket.creator.email !== DEFAULT_GUEST_EMAIL;
  const reporterName = contact.name || (isRealCreator ? ticket.creator.name : null) || null;
  const reporterPhone = contact.phone || (isRealCreator ? ticket.creator.phone : null) || null;
  const reporterEmail = contact.email || (isRealCreator ? ticket.creator.email : null) || null;

  return {
    ...baseTicket,
    reporterName,
    reporterPhone,
    reporterEmail,
    creator: ticket.creator
      ? {
          name: reporterName || ticket.creator.name,
          phone: reporterPhone,
          email: reporterEmail,
          department: ticket.creator.department || null,
        }
      : null,
  };
};

/**
 * 依據權限建立公開工單查詢之 Prisma select 欄位
 */
const buildPublicTicketSelect = (isAdmin) => {
  const select = {
    id: true,
    title: true,
    description: true,
    location: true,
    status: true,
    priority: true,
    createdAt: true,
    updatedAt: true,
    asset: {
      select: {
        id: true,
        assetTag: true,
        name: true,
        classroom: true,
        seatNumber: true,
        status: true,
      },
    },
    assignee: {
      select: {
        name: true,
      },
    },
    // 僅公開非內部備忘
    notes: {
      where: { isInternal: false },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: {
          select: {
            name: true,
            role: true,
          },
        },
      },
    },
  };

  // 僅在已驗證為管理員時才於資料庫查詢提報人聯絡資料
  if (isAdmin) {
    select.creator = {
      select: {
        name: true,
        phone: true,
        email: true,
        department: true,
      },
    };
  }

  return select;
};

/**
 * 1. 查看最近一個月內的電腦維修情況
 * 依報修日期由新到舊排序，只顯示最近一個月內建立的維修工單
 * - 一般訪客：僅回傳非敏感公開欄位，完全不包含聯絡人姓名、電話、Email
 * - 管理員：完整回傳聯絡人資訊供聯繫使用
 */
const getPublicRepairs = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const isAdmin = Boolean(req.isAdmin);

    // 計算一個月前的時間點 (30 天)
    const oneMonthAgo = new Date();
    oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

    const filter = {
      createdAt: {
        gte: oneMonthAgo,
      },
    };

    // 狀態過濾 (待維修 OPEN, 維修中 IN_PROGRESS, 維修完 RESOLVED/CLOSED)
    if (status) {
      if (status === 'RESOLVED') {
        filter.status = { in: ['RESOLVED', 'CLOSED'] };
      } else if (status === 'OPEN' || status === 'IN_PROGRESS') {
        filter.status = status;
      }
    }

    // 關鍵字搜尋 (工單號、設備名稱、設備編號/標籤、地點、標題、描述)
    if (search && search.trim()) {
      const q = search.trim();
      const numQuery = parseInt(q, 10);

      const orConditions = [
        { title: { contains: q } },
        { location: { contains: q } },
        { description: { contains: q } },
        {
          asset: {
            OR: [
              { assetTag: { contains: q } },
              { name: { contains: q } },
              { classroom: { contains: q } },
              { seatNumber: { contains: q } },
            ],
          },
        },
      ];

      if (!isNaN(numQuery)) {
        orConditions.push({ id: numQuery });
      }

      filter.OR = orConditions;
    }

    const rawTickets = await prisma.ticket.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      select: buildPublicTicketSelect(isAdmin),
    });

    let tickets = rawTickets.map((ticket) => formatPublicTicket(ticket, isAdmin));

    // 若非管理員使用關鍵字搜尋，排除僅命中已剝離之聯絡人個資區塊的結果
    if (!isAdmin && search && search.trim()) {
      const qLower = search.trim().toLowerCase();
      tickets = tickets.filter((t) => {
        const matchId = t.id.toString().includes(qLower);
        const matchTitle = (t.title || '').toLowerCase().includes(qLower);
        const matchLocation = (t.location || '').toLowerCase().includes(qLower);
        const matchDesc = (t.description || '').toLowerCase().includes(qLower);
        const matchAssetTag = (t.asset?.assetTag || '').toLowerCase().includes(qLower);
        const matchAssetName = (t.asset?.name || '').toLowerCase().includes(qLower);
        const matchClassroom = (t.asset?.classroom || '').toLowerCase().includes(qLower);
        const matchSeat = (t.asset?.seatNumber || '').toLowerCase().includes(qLower);
        return (
          matchId ||
          matchTitle ||
          matchLocation ||
          matchDesc ||
          matchAssetTag ||
          matchAssetName ||
          matchClassroom ||
          matchSeat
        );
      });
    }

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
 * 1-2. 查詢單筆公開報修工單詳情
 * - 一般訪客：完全過濾聯絡人姓名、電話、Email
 * - 管理員：回傳完整聯絡人資訊
 */
const getPublicRepairById = async (req, res, next) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ success: false, message: '工單編號格式不正確' });
    }

    const isAdmin = Boolean(req.isAdmin);

    const rawTicket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: buildPublicTicketSelect(isAdmin),
    });

    if (!rawTicket) {
      return res.status(404).json({ success: false, message: '找不到該筆報修工單' });
    }

    const ticket = formatPublicTicket(rawTicket, isAdmin);

    res.json({
      success: true,
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. 取得公開可報修之設備清單 (供手動輸入或下拉選擇)
 */
const getPublicAssets = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const q = search.trim();
      filter.OR = [
        { assetTag: { contains: q } },
        { name: { contains: q } },
        { classroom: { contains: q } },
        { seatNumber: { contains: q } },
      ];
    }

    const assets = await prisma.asset.findMany({
      where: filter,
      orderBy: [{ classroom: 'asc' }, { seatNumber: 'asc' }],
      select: {
        id: true,
        assetTag: true,
        name: true,
        classroom: true,
        seatNumber: true,
        status: true,
        specInfo: true,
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
 * 3. 透過設備 QR Code 標籤查詢特定設備資料 (QR Code 掃碼後自動帶入)
 */
const getPublicAssetByTag = async (req, res, next) => {
  try {
    const { tag } = req.params;

    if (!tag) {
      return res.status(400).json({ success: false, message: '請提供設備標籤 (Asset Tag)' });
    }

    const asset = await prisma.asset.findUnique({
      where: { assetTag: tag },
      select: {
        id: true,
        assetTag: true,
        name: true,
        classroom: true,
        seatNumber: true,
        status: true,
        specInfo: true,
        ipAddress: true,
      },
    });

    if (!asset) {
      return res.status(404).json({ success: false, message: `找不到設備標籤為 [${tag}] 的設備資料` });
    }

    res.json({
      success: true,
      asset,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. 一般使用者公開提交報修申請 (支援 QR Code 掃碼報修 與 手動輸入報修)
 * 不需要登入，自動建立工單並產生工單編號
 */
const createPublicTicket = async (req, res, next) => {
  try {
    const {
      title,
      description,
      location,
      priority,
      assetId,
      assetTag,
      reporterName,
      reporterPhone,
      reporterEmail,
      photoUrl,
    } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, message: '請填寫故障描述' });
    }

    if (!location && !assetTag && !assetId) {
      return res.status(400).json({ success: false, message: '請填寫或選擇設備地點與編號' });
    }

    // 1. 查找或確認關聯設備
    let matchedAsset = null;
    if (assetId) {
      matchedAsset = await prisma.asset.findUnique({ where: { id: parseInt(assetId, 10) } });
    } else if (assetTag) {
      matchedAsset = await prisma.asset.findUnique({ where: { assetTag: assetTag.trim() } });
    }

    // 計算最終地點字串
    let finalLocation = location ? location.trim() : '';
    if (matchedAsset && !finalLocation) {
      finalLocation = `${matchedAsset.classroom} ${matchedAsset.seatNumber} (${matchedAsset.name} / ${matchedAsset.assetTag})`;
    }

    // 2. 確定提報者帳號 (User 關聯)
    let creator = null;
    const cleanEmail = reporterEmail ? reporterEmail.trim().toLowerCase() : null;

    if (cleanEmail) {
      creator = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (!creator) {
        // 自動建立一般提報使用者
        const salt = await bcrypt.genSalt(10);
        const randomHash = await bcrypt.hash('Guest@' + Date.now(), salt);
        creator = await prisma.user.create({
          data: {
            email: cleanEmail,
            name: reporterName ? reporterName.trim() : '校內報修人員',
            phone: reporterPhone ? reporterPhone.trim() : null,
            role: 'USER',
            passwordHash: randomHash,
          },
        });
      }
    } else {
      // 若無提供 Email，使用系統預設訪客提報帳號
      const defaultGuestEmail = 'guest.reporter@school.edu.tw';
      creator = await prisma.user.findUnique({ where: { email: defaultGuestEmail } });
      if (!creator) {
        const salt = await bcrypt.genSalt(10);
        const defaultHash = await bcrypt.hash('GuestDefault2026!', salt);
        creator = await prisma.user.create({
          data: {
            email: defaultGuestEmail,
            name: '訪客與一般報修',
            role: 'USER',
            department: '一般提報',
            passwordHash: defaultHash,
          },
        });
      }
    }

    // 3. 組合故障描述與補充資訊（故障照片置於前，聯絡人資訊統一置於末端，便於公開端穩定清洗）
    let formattedDescription = description.trim();
    if (photoUrl) {
      formattedDescription += `\n\n【故障照片】\n${photoUrl}`;
    }

    const contactParts = [];
    if (reporterName) contactParts.push(`報修人：${reporterName.trim()}`);
    if (reporterPhone) contactParts.push(`聯絡電話：${reporterPhone.trim()}`);
    if (cleanEmail) contactParts.push(`電子信箱：${cleanEmail}`);

    if (contactParts.length > 0) {
      formattedDescription += `\n\n【聯絡人資訊】\n` + contactParts.join(' | ');
    }

    // 4. 決定工單標題
    const finalTitle = title && title.trim()
      ? title.trim()
      : (matchedAsset ? `[${matchedAsset.assetTag}] ${matchedAsset.name} 故障報修` : '電腦設備故障報修');

    // 5. 建立工單
    const ticket = await prisma.ticket.create({
      data: {
        title: finalTitle,
        description: formattedDescription,
        location: finalLocation || '未提供詳細地點',
        priority: priority || 'MEDIUM',
        status: 'OPEN',
        creatorId: creator.id,
        assetId: matchedAsset ? matchedAsset.id : null,
      },
      include: {
        asset: true,
        creator: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // 6. 若關聯了設備，將該設備狀態標記為 FAULTY (故障中)
    if (matchedAsset && matchedAsset.status === 'NORMAL') {
      await prisma.asset.update({
        where: { id: matchedAsset.id },
        data: { status: 'FAULTY' },
      });
    }

    res.status(201).json({
      success: true,
      message: '報修工單建立成功！系統已產生工單編號。',
      ticketNumber: ticket.id,
      ticket: {
        id: ticket.id,
        title: ticket.title,
        location: ticket.location,
        priority: ticket.priority,
        status: ticket.status,
        createdAt: ticket.createdAt,
        assetTag: matchedAsset?.assetTag || null,
        assetName: matchedAsset?.name || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicRepairs,
  getPublicRepairById,
  getPublicAssets,
  getPublicAssetByTag,
  createPublicTicket,
};

