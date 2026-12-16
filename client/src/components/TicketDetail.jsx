import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axiosInstance';

/**
 * 工單詳情組件
 * 根據 AuthContext 判斷角色：
 * - Agent / Admin：額外渲染「新增內部處理筆記」區塊
 * - 一般 User：隱藏該內部筆記操作區塊
 * @param {string|number} ticketId - 工單流水號
 * @param {Function} onBack - 返回或關閉詳情的回呼函式
 * @param {Function} onTicketUpdated - 當工單資料更新時的回呼函式
 */
export default function TicketDetail({ ticketId, onBack, onTicketUpdated }) {
  const { user } = useAuth();

  // 判斷是否為維修人員 (Agent) 或系統管理員 (Admin)
  const isAgent = user?.role === 'AGENT' || user?.role === 'ADMIN';

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 內部筆記與狀態更新表單狀態
  const [internalNote, setInternalNote] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  // 取得工單詳細資料
  const fetchTicketDetail = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/tickets/${ticketId}`);
      const data = res.ticket || res;
      setTicket(data);
      setNewStatus(data.status);
      if (onTicketUpdated) onTicketUpdated(data);
    } catch (err) {
      setError(err.response?.data?.message || '讀取工單資料失敗');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ticketId) {
      fetchTicketDetail();
    }
  }, [ticketId]);

  // 送出內部筆記 (Agent 專屬功能)
  const handleAddInternalNote = async (e) => {
    e.preventDefault();
    if (!internalNote.trim()) return;

    setSubmittingNote(true);
    try {
      // 1. 若狀態有變更，先更新工單狀態
      if (newStatus && newStatus !== ticket.status) {
        await api.patch(`/tickets/${ticketId}/status`, { status: newStatus });
      }

      // 2. 新增內部處理筆記 (標記 isInternal: true)
      await api.post(`/tickets/${ticketId}/notes`, {
        content: internalNote,
        isInternal: true,
      });

      setInternalNote('');
      await fetchTicketDetail(); // 重新整理詳情
      alert('✅ 內部處理筆記已成功儲存！');
    } catch (err) {
      alert(`新增內部筆記失敗: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmittingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="card" style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
        正在載入工單詳情...
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="card" style={{ color: '#ef4444' }}>
        <p>{error || '查無此工單資料'}</p>
        {onBack && (
          <button className="btn btn-secondary" onClick={onBack} style={{ marginTop: '12px' }}>
            返回
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="card">
      {/* 標題與頂部狀態 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <span style={{ fontSize: '13px', color: '#64748b' }}>工單編號 #{ticket.id}</span>
          <h2 style={{ fontSize: '1.4rem', marginTop: '4px', marginBottom: '8px' }}>{ticket.title}</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className={`badge badge-${ticket.status?.toLowerCase() || 'open'}`}>
              狀態：{ticket.status}
            </span>
            <span className="badge" style={{ background: '#f1f5f9', color: '#334155' }}>
              優先級：{ticket.priority}
            </span>
          </div>
        </div>

        {onBack && (
          <button className="btn btn-secondary" onClick={onBack} style={{ fontSize: '13px' }}>
            ← 返回列表
          </button>
        )}
      </div>

      {/* 設備位置與基本資訊 */}
      <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
        <p style={{ marginBottom: '8px' }}>📍 <strong>設備位置：</strong>{ticket.location}</p>
        <p style={{ marginBottom: '8px' }}>👤 <strong>提報人員：</strong>{ticket.creator?.name || '未知使用者'} ({ticket.creator?.department || '未填系所'})</p>
        <p style={{ marginBottom: '8px' }}>🛠️ <strong>處理人員：</strong>{ticket.assignee ? `${ticket.assignee.name} (${ticket.assignee.email})` : '尚待派案中'}</p>
        <p style={{ marginBottom: '8px' }}>🕒 <strong>報修時間：</strong>{new Date(ticket.createdAt).toLocaleString('zh-TW')}</p>
        <div style={{ marginTop: '12px' }}>
          <strong>問題詳述：</strong>
          <p style={{ marginTop: '6px', whiteSpace: 'pre-line', color: '#334155' }}>{ticket.description}</p>
        </div>
      </div>

      {/* 歷程動態檢視 (公開備忘與內部備忘按權限展示) */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
          💬 處理歷程與維修溝通
        </h3>
        {ticket.notes && ticket.notes.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ticket.notes.map((note) => (
              <div
                key={note.id}
                style={{
                  padding: '12px',
                  borderRadius: '6px',
                  border: note.isInternal ? '1px dashed #f59e0b' : '1px solid #e2e8f0',
                  background: note.isInternal ? '#fffbeb' : '#ffffff',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px' }}>
                  <strong>
                    {note.author?.name || '工程師'} ({note.author?.role || 'AGENT'})
                    {note.isInternal && <span style={{ color: '#d97706', marginLeft: '6px' }}>[內部工程備忘]</span>}
                  </strong>
                  <span style={{ color: '#94a3b8' }}>{new Date(note.createdAt).toLocaleString('zh-TW')}</span>
                </div>
                <p style={{ fontSize: '14px', whiteSpace: 'pre-line' }}>{note.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>目前尚無維修回覆動態。</p>
        )}
      </div>

      {/* ======================================================== */}
      {/* 核心需求：僅當角色為 Agent 或 Admin 時額外渲染內部筆記區塊 */}
      {/* ======================================================== */}
      {isAgent && (
        <div
          style={{
            marginTop: '20px',
            padding: '16px',
            backgroundColor: '#fffbeb',
            border: '1px solid #fcd34d',
            borderRadius: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span style={{ fontSize: '1.2rem' }}>🔒</span>
            <h3 style={{ margin: 0, fontSize: '1rem', color: '#92400e' }}>
              新增內部處理筆記 (僅維修工程師與管理員可見)
            </h3>
          </div>

          <form onSubmit={handleAddInternalNote}>
            <div className="input-group" style={{ marginBottom: '10px' }}>
              <label htmlFor="agent-status" style={{ fontSize: '13px', color: '#78350f' }}>更新工單狀態：</label>
              <select
                id="agent-status"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                disabled={submittingNote}
                style={{ maxWidth: '240px' }}
              >
                <option value="OPEN">待處理 (OPEN)</option>
                <option value="IN_PROGRESS">處理中 (IN_PROGRESS)</option>
                <option value="RESOLVED">已解決 (RESOLVED)</option>
                <option value="CLOSED">已結案 (CLOSED)</option>
              </select>
            </div>

            <div className="input-group">
              <label htmlFor="agent-note" style={{ fontSize: '13px', color: '#78350f' }}>維修內部紀錄與處理備忘：</label>
              <textarea
                id="agent-note"
                rows="3"
                placeholder="例如：已更換 Kingston DDR4 8G 記憶體；BIOS 韌體已刷至最新；測試烤機完成..."
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                disabled={submittingNote}
                required
              />
            </div>

            <button
              type="submit"
              className="btn"
              style={{ backgroundColor: '#d97706', borderColor: '#d97706', fontSize: '13px' }}
              disabled={submittingNote}
            >
              {submittingNote ? '儲存中...' : '送出內部處理筆記'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

