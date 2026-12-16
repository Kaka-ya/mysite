import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import Navbar from '../components/Navbar';

export default function Dashboard() {
  const user = JSON.parse(sessionStorage.getItem('user') || '{}');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  // 新工單表單
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    priority: 'MEDIUM',
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchTickets = async () => {
    try {
      const res = await api.get('/tickets');
      setTickets(res.tickets || []);
    } catch (err) {
      console.error('讀取工單失敗:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      await api.post('/tickets', form);
      setMessage('✅ 工單已成功提報！維修人員將盡快處理。');
      setForm({ title: '', description: '', location: '', priority: 'MEDIUM' });
      fetchTickets();
    } catch (err) {
      setMessage(`❌ 提報失敗: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div style={{ marginBottom: '24px' }}>
          <h2>歡迎回來，{user.name} 👋</h2>
          <p style={{ color: '#64748b' }}>
            身分：<strong>{user.role}</strong> | 系所：{user.department || '未設定'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* 左側：快速新增工單 */}
          <div className="card">
            <h2>📝 線上電腦報修提報</h2>
            {message && (
              <div style={{ padding: '10px', borderRadius: '6px', marginBottom: '14px', background: message.startsWith('✅') ? '#dcfce7' : '#fee2e2', color: message.startsWith('✅') ? '#166534' : '#991b1b', fontSize: '14px' }}>
                {message}
              </div>
            )}
            <form onSubmit={handleCreateTicket}>
              <div className="input-group">
                <label>故障簡述 (標題) *</label>
                <input
                  type="text"
                  placeholder="例如: 電腦無法開機 / 藍底白字 / 螢幕無訊號"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>故障地點 / 機器編號 *</label>
                <input
                  type="text"
                  placeholder="例如: 電資大樓 302 教室 23 號主機"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>緊急程度</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  <option value="LOW">低 (LOW) - 不影響日常授課</option>
                  <option value="MEDIUM">中 (MEDIUM) - 一般教學電腦</option>
                  <option value="HIGH">高 (HIGH) - 授課教師專用機</option>
                  <option value="URGENT">緊急 (URGENT) - 全教室斷網或伺服器異常</option>
                </select>
              </div>

              <div className="input-group">
                <label>詳細狀況描述 *</label>
                <textarea
                  rows="3"
                  placeholder="請詳述開機提示訊息、蜂鳴聲或操作過程..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                ></textarea>
              </div>

              <button type="submit" className="btn" disabled={submitting} style={{ width: '100%' }}>
                {submitting ? '提報中...' : '送出報修工單'}
              </button>
            </form>
          </div>

          {/* 右側：最近工單狀態速覽 */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2>📋 近期工單概覽</h2>
              <Link to="/tickets" style={{ fontSize: '13px', color: '#2563eb' }}>查看完整工單</Link>
            </div>

            {loading ? (
              <p>載入中...</p>
            ) : tickets.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '14px' }}>目前尚無任何報修紀錄。</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {tickets.slice(0, 5).map((t) => (
                  <div key={t.id} style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '15px' }}>#{t.id} {t.title}</strong>
                      <span className={`badge badge-${t.status.toLowerCase()}`}>{t.status}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                      📍 {t.location} | 優先度: {t.priority}
                    </div>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                      提報時間: {new Date(t.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

