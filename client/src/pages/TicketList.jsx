import React, { useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import Navbar from '../components/Navbar';

export default function TicketList() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [noteContent, setNoteContent] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTickets = async () => {
    try {
      const res = await api.get('/tickets');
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
      alert('無法載入工單詳情: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim() || !selectedTicket) return;

    try {
      await api.post(`/tickets/${selectedTicket.id}/notes`, {
        content: noteContent,
      });
      setNoteContent('');
      loadTicketDetail(selectedTicket.id); // 重新載入最新備註
    } catch (err) {
      alert('新增備註失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  return (
    <div>
      <Navbar />
      <div className="container">
        <h2>📋 我的電腦報修紀錄</h2>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>
          點選任何一筆工單可檢視詳細維修進度與客服回覆
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: selectedTicket ? '1fr 1fr' : '1fr', gap: '20px' }}>
          {/* 左側：工單清單列表 */}
          <div className="card">
            {loading ? (
              <p>載入工單中...</p>
            ) : tickets.length === 0 ? (
              <p style={{ color: '#64748b' }}>目前尚無任何報修工單</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>編號</th>
                    <th>標題</th>
                    <th>地點</th>
                    <th>狀態</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id} style={{ background: selectedTicket?.id === t.id ? '#f1f5f9' : 'transparent' }}>
                      <td>#{t.id}</td>
                      <td><strong>{t.title}</strong></td>
                      <td>{t.location}</td>
                      <td>
                        <span className={`badge badge-${t.status.toLowerCase()}`}>
                          {t.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                          onClick={() => loadTicketDetail(t.id)}
                        >
                          詳情 ({t._count?.notes || 0})
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* 右側：單一工單進度與備註互動 */}
          {selectedTicket && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>工單 #{selectedTicket.id}: {selectedTicket.title}</h3>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '4px 8px', fontSize: '12px' }}
                  onClick={() => setSelectedTicket(null)}
                >
                  關閉
                </button>
              </div>

              <div style={{ margin: '14px 0', fontSize: '14px', lineHeight: '1.8' }}>
                <p><strong>故障地點：</strong>{selectedTicket.location}</p>
                <p><strong>當前狀態：</strong><span className={`badge badge-${selectedTicket.status.toLowerCase()}`}>{selectedTicket.status}</span></p>
                <p><strong>緊急程度：</strong>{selectedTicket.priority}</p>
                <p><strong>提報人：</strong>{selectedTicket.creator?.name} ({selectedTicket.creator?.email})</p>
                <p><strong>處理工程師：</strong>{selectedTicket.assignee ? `${selectedTicket.assignee.name} (${selectedTicket.assignee.email})` : '尚待派案中'}</p>
                <p><strong>問題描述：</strong></p>
                <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #e2e8f0', whiteSpace: 'pre-wrap' }}>
                  {selectedTicket.description}
                </div>
              </div>

              <hr style={{ margin: '16px 0', borderColor: '#e2e8f0' }} />

              <h4>💬 維修歷程與溝通備註</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '12px 0', maxHeight: '250px', overflowY: 'auto' }}>
                {selectedTicket.notes && selectedTicket.notes.length > 0 ? (
                  selectedTicket.notes.map((n) => (
                    <div key={n.id} style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '6px', borderLeft: '3px solid #2563eb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b' }}>
                        <span>{n.author?.name} ({n.author?.role})</span>
                        <span>{new Date(n.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <div style={{ marginTop: '4px', fontSize: '13px' }}>{n.content}</div>
                    </div>
                  ))
                ) : (
                  <p style={{ color: '#94a3b8', fontSize: '13px' }}>尚未有任何後續回覆紀錄。</p>
                )}
              </div>

              <form onSubmit={handleAddNote} style={{ marginTop: '12px' }}>
                <div className="input-group">
                  <input
                    type="text"
                    placeholder="補充說明或回覆問題..."
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn" style={{ width: '100%' }}>
                  送出補充說明
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

