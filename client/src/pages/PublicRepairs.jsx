import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import {
  IconSearch,
  IconRefresh,
  IconLaptop,
  IconClock,
  IconCheckCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconFileText,
  IconX,
  IconWrench,
  IconShield
} from '../components/Icons';

export default function PublicRepairs() {
  const { isAdmin } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'IN_PROGRESS' | 'OPEN' | 'RESOLVED'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);

  // 判斷該筆工單是否具有可顯示之聯絡人個資（僅限已登入管理員且 API 有回傳資料）
  const hasContactInfo = (ticket) =>
    Boolean(isAdmin && ticket && (ticket.reporterName || ticket.reporterPhone || ticket.reporterEmail));

  // 載入最近一個月之工單資料
  const fetchRepairs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/public/repairs');
      setTickets(res.tickets || []);
    } catch (err) {
      console.error('取得維修情況失敗:', err);
    } finally {
      setLoading(false);
    }
  };

  // 查看單筆工單詳情（同步向單筆查詢 API 取得最新資料）
  const handleSelectTicket = async (ticket) => {
    setSelectedTicket(ticket);
    try {
      const res = await api.get(`/public/repairs/${ticket.id}`);
      if (res.ticket) {
        setSelectedTicket(res.ticket);
      }
    } catch (err) {
      console.error('取得單筆報修詳情失敗:', err);
    }
  };

  useEffect(() => {
    fetchRepairs();
  }, [isAdmin]);

  // 計算三種狀態的工單數量
  const inProgressList = tickets.filter((t) => t.status === 'IN_PROGRESS');
  const openList = tickets.filter((t) => t.status === 'OPEN');
  const resolvedList = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED');

  // 篩選工單
  const filteredTickets = tickets.filter((t) => {
    if (activeTab === 'IN_PROGRESS' && t.status !== 'IN_PROGRESS') return false;
    if (activeTab === 'OPEN' && t.status !== 'OPEN') return false;
    if (activeTab === 'RESOLVED' && t.status !== 'RESOLVED' && t.status !== 'CLOSED') return false;

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      const matchId = t.id.toString().includes(q);
      const matchTitle = (t.title || '').toLowerCase().includes(q);
      const matchLocation = (t.location || '').toLowerCase().includes(q);
      const matchDesc = (t.description || '').toLowerCase().includes(q);
      const matchAssetTag = (t.asset?.assetTag || '').toLowerCase().includes(q);
      const matchAssetName = (t.asset?.name || '').toLowerCase().includes(q);
      const matchContact =
        isAdmin &&
        ((t.reporterName || '').toLowerCase().includes(q) ||
          (t.reporterPhone || '').toLowerCase().includes(q) ||
          (t.reporterEmail || '').toLowerCase().includes(q));
      return matchId || matchTitle || matchLocation || matchDesc || matchAssetTag || matchAssetName || matchContact;
    }
    return true;
  });

  // 僅在管理員已登入且至少有一筆工單含聯絡人資訊時，才渲染聯絡人欄位
  const showContactColumn = isAdmin && filteredTickets.some((t) => hasContactInfo(t));

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="page-shell repairs-page" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-color)', display: 'flex', flexDirection: 'column' }}>
      {/* 頂部導覽列 */}
      <header
        style={{
          background: 'var(--surface-base)',
          borderBottom: '1px solid var(--border)',
          padding: '16px 24px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link
              to="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--success-surface)',
                border: '1px solid var(--success-border)',
                color: 'var(--success)',
                textDecoration: 'none',
              }}
            >
              <IconLaptop size={20} />
            </Link>
            <div>
              <h1 className="title-2" style={{ margin: 0, color: 'var(--text-main)', fontWeight: 700 }}>
                電腦維修情況查詢
              </h1>
              <p className="caption-5" style={{ margin: 0, color: 'var(--text-muted)' }}>
                Public Repair Status Dashboard
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {isAdmin && (
              <Link to="/admin/dashboard" className="btn btn-purple" style={{ padding: '8px 14px', fontSize: '13px' }}>
                <IconShield size={15} />
                管理後台
              </Link>
            )}
            <Link to="/report" className="btn" style={{ padding: '8px 14px', fontSize: '13px' }}>
              <IconWrench size={15} />
              故障報修
            </Link>
            <Link to="/" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>
              <IconArrowLeft size={15} />
              返回首頁
            </Link>
          </div>
        </div>
      </header>

      {/* 主體內容 */}
      <main style={{ flex: 1, maxWidth: '1120px', width: '100%', margin: '0 auto', padding: '32px 16px 64px' }}>
        {/* 看板說明 Banner */}
        <div
          className="card"
          style={{
            padding: '24px',
            marginBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h2 className="heading-6" style={{ color: 'var(--text-main)', marginBottom: '6px' }}>
                全校電腦維修進度即時看板
              </h2>
              <p className="body-6" style={{ color: 'var(--text-muted)', margin: 0 }}>
                公開透明查詢：即時彙整展示最近一個月內建立之工單資料，依提報時間新到舊排序。
              </p>
            </div>
            <button
              onClick={fetchRepairs}
              className="btn btn-secondary"
              style={{ padding: '8px 14px', fontSize: '13px' }}
              disabled={loading}
            >
              <IconRefresh size={15} />
              {loading ? '更新中...' : '重新整理'}
            </button>
          </div>
        </div>

        {/* 搜尋欄位 */}
        <div style={{ marginBottom: '20px', position: 'relative' }}>
          <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>
            <IconSearch size={18} />
          </div>
          <input
            type="text"
            placeholder="依設備名稱、設備編號 (Asset Tag)、工單編號或教室地點快速搜尋..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
            style={{
              paddingLeft: '42px',
              paddingRight: searchTerm ? '40px' : '16px',
              paddingTop: '12px',
              paddingBottom: '12px',
              borderRadius: 'var(--radius-xl)',
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              style={{
                position: 'absolute',
                right: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconX size={16} />
            </button>
          )}
        </div>

        {/* 狀態切換頁籤 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          {/* 全部 */}
          <button
            onClick={() => setActiveTab('ALL')}
            className="btn"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: activeTab === 'ALL' ? 'var(--primary-surface)' : 'var(--surface-base)',
              borderColor: activeTab === 'ALL' ? 'var(--primary)' : 'var(--border)',
              color: activeTab === 'ALL' ? 'var(--primary)' : 'var(--text-secondary)',
              borderWidth: '1px',
              fontWeight: 600,
              fontSize: '14px',
              justifyContent: 'space-between',
            }}
          >
            <span>全部工單</span>
            <span className="font-mono" style={{ opacity: 0.8 }}>({tickets.length})</span>
          </button>

          {/* 1. 維修中 */}
          <button
            onClick={() => setActiveTab('IN_PROGRESS')}
            className="btn"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: activeTab === 'IN_PROGRESS' ? 'var(--warning-surface)' : 'var(--surface-base)',
              borderColor: activeTab === 'IN_PROGRESS' ? 'var(--warning)' : 'var(--border)',
              color: activeTab === 'IN_PROGRESS' ? 'var(--warning)' : 'var(--text-secondary)',
              borderWidth: '1px',
              fontWeight: 600,
              fontSize: '14px',
              justifyContent: 'space-between',
            }}
          >
            <span>1. 維修中</span>
            <span className="badge badge-in_progress">{inProgressList.length}</span>
          </button>

          {/* 2. 待維修 */}
          <button
            onClick={() => setActiveTab('OPEN')}
            className="btn"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: activeTab === 'OPEN' ? 'var(--primary-surface)' : 'var(--surface-base)',
              borderColor: activeTab === 'OPEN' ? 'var(--primary)' : 'var(--border)',
              color: activeTab === 'OPEN' ? 'var(--primary)' : 'var(--text-secondary)',
              borderWidth: '1px',
              fontWeight: 600,
              fontSize: '14px',
              justifyContent: 'space-between',
            }}
          >
            <span>2. 待維修</span>
            <span className="badge badge-open">{openList.length}</span>
          </button>

          {/* 3. 維修完 */}
          <button
            onClick={() => setActiveTab('RESOLVED')}
            className="btn"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: activeTab === 'RESOLVED' ? 'var(--success-surface)' : 'var(--surface-base)',
              borderColor: activeTab === 'RESOLVED' ? 'var(--success)' : 'var(--border)',
              color: activeTab === 'RESOLVED' ? 'var(--success)' : 'var(--text-secondary)',
              borderWidth: '1px',
              fontWeight: 600,
              fontSize: '14px',
              justifyContent: 'space-between',
            }}
          >
            <span>3. 維修完</span>
            <span className="badge badge-resolved">{resolvedList.length}</span>
          </button>
        </div>

        {/* 工單列表清單 */}
        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
              <IconRefresh size={28} className="animate-spin" color="var(--primary)" />
            </div>
            <div className="body-4">正在載入最近一個月之維修工單...</div>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--surface-subtle)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <IconFileText size={24} />
            </div>
            <div className="title-3" style={{ color: 'var(--text-main)', marginBottom: '4px' }}>
              查無符合條件之維修紀錄
            </div>
            <p className="caption-2" style={{ color: 'var(--text-muted)' }}>
              {searchTerm ? '建議您清除搜尋關鍵字以檢視所有案件' : '目前所選分類尚無工單'}
            </p>
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-responsive" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table" style={{ margin: 0 }}>
                <thead>
                  <tr>
                    <th style={{ width: '90px' }}>工單編號</th>
                    <th>設備名稱</th>
                    <th>設備編號</th>
                    <th>設備位置</th>
                    <th style={{ minWidth: '220px' }}>故障描述</th>
                    {showContactColumn && <th>聯絡人資訊</th>}
                    <th>報修日期</th>
                    <th>維修狀態</th>
                    <th>完工日期</th>
                    <th style={{ width: '80px', textAlign: 'center' }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => {
                    const isCompleted = t.status === 'RESOLVED' || t.status === 'CLOSED';
                    return (
                      <tr key={t.id}>
                        <td>
                          <span className="font-mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            #{t.id}
                          </span>
                        </td>
                        <td>
                          <strong style={{ color: 'var(--text-main)' }}>{t.asset?.name || '電腦設備'}</strong>
                        </td>
                        <td>
                          {t.asset?.assetTag ? (
                            <span className="badge" style={{ background: 'var(--surface-subtle)', color: 'var(--text-secondary)' }}>
                              {t.asset.assetTag}
                            </span>
                          ) : (
                            <span className="caption-5" style={{ color: 'var(--text-subtle)' }}>未綁定</span>
                          )}
                        </td>
                        <td style={{ fontSize: '13px' }}>{t.location}</td>
                        <td style={{ fontSize: '13px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.title}</div>
                          <div
                            style={{
                              color: 'var(--text-muted)',
                              fontSize: '12px',
                              maxWidth: '260px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              marginTop: '2px',
                            }}
                          >
                            {(t.description || '').split('\n')[0]}
                          </div>
                        </td>
                        {showContactColumn && (
                          <td style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                            {t.reporterName && <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.reporterName}</div>}
                            {t.reporterPhone && <div className="font-mono">{t.reporterPhone}</div>}
                            {t.reporterEmail && <div className="font-mono" style={{ color: 'var(--text-muted)' }}>{t.reporterEmail}</div>}
                          </td>
                        )}
                        <td className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {formatDate(t.createdAt)}
                        </td>
                        <td>
                          {t.status === 'OPEN' && <span className="badge badge-open">待維修</span>}
                          {t.status === 'IN_PROGRESS' && <span className="badge badge-in_progress">維修中</span>}
                          {isCompleted && <span className="badge badge-resolved">維修完</span>}
                        </td>
                        <td className="font-mono" style={{ fontSize: '12px', color: isCompleted ? 'var(--success)' : 'var(--text-subtle)' }}>
                          {isCompleted ? formatDate(t.updatedAt) : '排程中'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={() => handleSelectTicket(t)}
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '12px' }}
                            title="查看工單內容"
                          >
                            查看
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 單筆工單詳細內容 Modal */}
        {selectedTicket && (
          <div className="modal-overlay" onClick={() => setSelectedTicket(null)}>
            <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <IconFileText size={20} color="var(--primary)" />
                  <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                    工單詳情 #{selectedTicket.id}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedTicket(null)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <IconX size={20} />
                </button>
              </div>

              <div className="card-inner" style={{ marginBottom: '20px', lineHeight: '1.9' }}>
                <div><strong style={{ color: 'var(--text-secondary)' }}>報修標題：</strong>{selectedTicket.title}</div>
                <div><strong style={{ color: 'var(--text-secondary)' }}>設備名稱：</strong>{selectedTicket.asset?.name || '電腦設備'}</div>
                <div><strong style={{ color: 'var(--text-secondary)' }}>設備編號：</strong><span className="font-mono">{selectedTicket.asset?.assetTag || '未提供'}</span></div>
                <div><strong style={{ color: 'var(--text-secondary)' }}>設備位置：</strong>{selectedTicket.location}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <strong style={{ color: 'var(--text-secondary)' }}>目前狀態：</strong>
                  {selectedTicket.status === 'OPEN' && <span className="badge badge-open">待維修 (OPEN)</span>}
                  {selectedTicket.status === 'IN_PROGRESS' && <span className="badge badge-in_progress">維修中 (IN_PROGRESS)</span>}
                  {(selectedTicket.status === 'RESOLVED' || selectedTicket.status === 'CLOSED') && (
                    <span className="badge badge-resolved">維修完 (RESOLVED)</span>
                  )}
                </div>
                <div><strong style={{ color: 'var(--text-secondary)' }}>報修時間：</strong><span className="font-mono">{formatDate(selectedTicket.createdAt)}</span></div>
                {(selectedTicket.status === 'RESOLVED' || selectedTicket.status === 'CLOSED') && (
                  <div><strong style={{ color: 'var(--text-secondary)' }}>完工時間：</strong><span className="font-mono">{formatDate(selectedTicket.updatedAt)}</span></div>
                )}
                {selectedTicket.assignee && (
                  <div><strong style={{ color: 'var(--text-secondary)' }}>負責技師：</strong>{selectedTicket.assignee.name}</div>
                )}
                {/* 聯絡人個資：僅在已登入管理員且 API 有回傳資料時渲染，一般使用者完全不渲染 */}
                {hasContactInfo(selectedTicket) && (
                  <>
                    {selectedTicket.reporterName && (
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>聯絡人姓名：</strong>
                        {selectedTicket.reporterName}
                      </div>
                    )}
                    {selectedTicket.reporterPhone && (
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>聯絡電話：</strong>
                        <span className="font-mono">{selectedTicket.reporterPhone}</span>
                      </div>
                    )}
                    {selectedTicket.reporterEmail && (
                      <div>
                        <strong style={{ color: 'var(--text-secondary)' }}>電子信箱：</strong>
                        <span className="font-mono">{selectedTicket.reporterEmail}</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <strong className="title-4" style={{ color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
                  故障狀況詳述：
                </strong>
                <div
                  style={{
                    backgroundColor: 'var(--surface-base)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '12px 14px',
                    fontSize: '13px',
                    lineHeight: '1.6',
                    whiteSpace: 'pre-wrap',
                    color: 'var(--text-secondary)',
                    maxHeight: '180px',
                    overflowY: 'auto',
                  }}
                >
                  {(selectedTicket.description || '').trim()}
                </div>
              </div>

              {/* 公開處置回覆 */}
              {selectedTicket.notes && selectedTicket.notes.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                  <strong className="title-4" style={{ color: 'var(--text-main)', display: 'block', marginBottom: '8px' }}>
                    維修處置回覆：
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedTicket.notes.map((n) => (
                      <div key={n.id} className="card-inner" style={{ borderLeft: '3px solid var(--success)', padding: '10px 12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 600 }}>{n.author?.name} ({n.author?.role === 'ADMIN' ? '管理員' : '工程師'})</span>
                          <span className="font-mono">{formatDate(n.createdAt)}</span>
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--text-main)' }}>{n.content}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ textAlign: 'right', marginTop: '20px' }}>
                <button onClick={() => setSelectedTicket(null)} className="btn btn-secondary">
                  關閉視窗
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
