import React, { useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import Navbar from '../components/Navbar';

export default function AgentDesk() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const url = statusFilter ? `/tickets?status=${statusFilter}` : '/tickets';
      const res = await api.get(url);
      setTickets(res.tickets || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadTicketDetail = async (id) => {
    try {
      const res = await api.get(`/tickets/${id}`);
      setSelectedTicket(res.ticket);
    } catch (err) {
      alert('無法載入工單: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedTicket) return;
    try {
      await api.patch(`/tickets/${selectedTicket.id}/status`, { status: newStatus });
      alert(`已將工單 #${selectedTicket.id} 狀態變更為 [${newStatus}]`);
      loadTicketDetail(selectedTicket.id);
      fetchTickets();
    } catch (err) {
      alert('更新失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim() || !selectedTicket) return;

    try {
      await api.post(`/tickets/${selectedTicket.id}/notes`, {
        content: noteContent,
        isInternal,
      });
      setNoteContent('');
      setIsInternal(false);
      loadTicketDetail(selectedTicket.id);
    } catch (err) {
      alert('新增備註失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter]);

  return (
    <div>
      <Navbar />
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2>🔧 維修工程師派工與處理工作台 (Agent Desk)</h2>
            <p style={{ color: '#64748b' }}>權限限定：維修人員 (AGENT) 與 系統管理員 (ADMIN)</p>
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            >
              <option value="">全部狀態</option>
              <option value="OPEN">待處理 (OPEN)</option>
              <option value="IN_PROGRESS">處理中 (IN_PROGRESS)</option>
              <option value="RESOLVED">已解決 (RESOLVED)</option>
              <option value="CLOSED">已結案 (CLOSED)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: selectedTicket ? '1fr 1fr' : '1fr', gap: '20px' }}>
          {/* 左側：工單清單 */}
          <div className="card">
            {loading ? (
              <p>載入全校工單中...</p>
            ) : tickets.length === 0 ? (
              <p style={{ color: '#64748b' }}>目前無符合條件之工單。</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>報修問題</th>
                    <th>地點</th>
                    <th>提報者</th>
                    <th>狀態</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id} style={{ background: selectedTicket?.id === t.id ? '#f1f5f9' : 'transparent' }}>
                      <td>{t.id}</td>
                      <td><strong>{t.title}</strong></td>
                      <td>{t.location}</td>
                      <td>{t.creator?.name || '未知'}</td>
                      <td><span className={`badge badge-${t.status.toLowerCase()}`}>{t.status}</span></td>
                      <td>
                        <button
                          className="btn"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                          onClick={() => loadTicketDetail(t.id)}
                        >
                          處理
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* 右側：工單處置面板 */}
          {selectedTicket && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>工單 #{selectedTicket.id}: {selectedTicket.title}</h3>
                <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => setSelectedTicket(null)}>
                  收合
                </button>
              </div>

              <div style={{ marginTop: '12px', fontSize: '14px' }}>
                <p><strong>地點：</strong>{selectedTicket.location}</p>
                <p><strong>提報人：</strong>{selectedTicket.creator?.name} ({selectedTicket.creator?.email} / {selectedTicket.creator?.phone || '無電話'})</p>
                <p><strong>詳細描述：</strong></p>
                <div style={{ background: '#f8fafc', padding: '8px', borderRadius: '4px', border: '1px solid #e2e8f0', margin: '6px 0' }}>
                  {selectedTicket.description}
                </div>
              </div>

              <div style={{ margin: '16px 0' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>⚡ 變更處理狀態：</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="btn" style={{ background: '#3b82f6', fontSize: '12px' }} onClick={() => handleUpdateStatus('OPEN')}>
                    設為 OPEN
                  </button>
                  <button className="btn" style={{ background: '#f59e0b', fontSize: '12px' }} onClick={() => handleUpdateStatus('IN_PROGRESS')}>
                    設為 IN_PROGRESS (處理中)
                  </button>
                  <button className="btn" style={{ background: '#10b981', fontSize: '12px' }} onClick={() => handleUpdateStatus('RESOLVED')}>
                    設為 RESOLVED (已修復)
                  </button>
                  <button className="btn" style={{ background: '#64748b', fontSize: '12px' }} onClick={() => handleUpdateStatus('CLOSED')}>
                    設為 CLOSED (結案)
                  </button>
                </div>
              </div>

              <hr style={{ margin: '16px 0', borderColor: '#e2e8f0' }} />

              <h4>維修備忘與溝通紀錄</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '10px 0', maxHeight: '180px', overflowY: 'auto' }}>
                {selectedTicket.notes && selectedTicket.notes.length > 0 ? (
                  selectedTicket.notes.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        background: n.isInternal ? '#fef3c7' : '#f8fafc',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        borderLeft: n.isInternal ? '4px solid #f59e0b' : '4px solid #2563eb',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b' }}>
                        <span>
                          {n.author?.name} ({n.author?.role}) {n.isInternal && <strong style={{ color: '#b45309' }}>[內部備忘]</strong>}
                        </span>
                        <span>{new Date(n.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <div style={{ marginTop: '4px', fontSize: '13px' }}>{n.content}</div>
                    </div>
                  ))
                ) : (
                  <p style={{ color: '#94a3b8', fontSize: '13px' }}>暫無任何備註紀錄。</p>
                )}
              </div>

              <form onSubmit={handleAddNote} style={{ marginTop: '12px' }}>
                <div className="input-group">
                  <input
                    type="text"
                    placeholder="輸入工程師檢測回報或備忘錄..."
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <input
                    type="checkbox"
                    id="internalChk"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                  />
                  <label htmlFor="internalChk" style={{ fontSize: '13px', cursor: 'pointer', color: '#b45309', fontWeight: 500 }}>
                    🔒 設定為內部備忘 (僅工程師/管理員可見，提報學生不可見)
                  </label>
                </div>
                <button type="submit" className="btn" style={{ width: '100%' }}>
                  送出處置備註
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

