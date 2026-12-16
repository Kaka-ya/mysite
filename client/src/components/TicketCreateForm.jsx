import React, { useState } from 'react';
import api from '../api/axiosInstance';

/**
 * 報修單核心建立表單組件
 * 包含：標題、設備位置、問題描述與提交按鈕
 * @param {Function} onTicketCreated - 提交成功後的回呼函式
 */
export default function TicketCreateForm({ onTicketCreated }) {
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    category: 'HARDWARE',
    priority: 'MEDIUM',
    description: '',
  });

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    // 前端欄位驗證
    if (!formData.title.trim() || !formData.location.trim() || !formData.description.trim()) {
      setFeedback({ type: 'error', message: '請完整填寫報修標題、設備位置與問題描述！' });
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/tickets', formData);
      setFeedback({ type: 'success', message: '✅ 報修單提報成功！維修人員將會盡速排程處理。' });

      // 重置表單
      setFormData({
        title: '',
        location: '',
        category: 'HARDWARE',
        priority: 'MEDIUM',
        description: '',
      });

      if (onTicketCreated) {
        onTicketCreated(res.ticket || res);
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || '提報失敗，請確認後端連線後重試';
      setFeedback({ type: 'error', message: `❌ ${errMsg}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>📝 填寫校園電腦報修單</h2>

      {feedback.message && (
        <div
          style={{
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '16px',
            fontSize: '14px',
            backgroundColor: feedback.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: feedback.type === 'success' ? '#166534' : '#991b1b',
          }}
        >
          {feedback.message}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* 1. 報修標題 */}
        <div className="input-group">
          <label htmlFor="title">報修標題 <span style={{ color: 'red' }}>*</span></label>
          <input
            id="title"
            name="title"
            type="text"
            placeholder="例如：主機無法開機、螢幕藍底白字、無網路"
            value={formData.title}
            onChange={handleChange}
            disabled={loading}
            required
          />
        </div>

        {/* 2. 設備位置 */}
        <div className="input-group">
          <label htmlFor="location">設備詳細位置 <span style={{ color: 'red' }}>*</span></label>
          <input
            id="location"
            name="location"
            type="text"
            placeholder="例如：資工館 302 電腦教室 #PC-15、圖書館 2F 檢索區"
            value={formData.location}
            onChange={handleChange}
            disabled={loading}
            required
          />
        </div>

        {/* 分類與緊急程度 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label htmlFor="category">故障類別</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="HARDWARE">硬體故障 (螢幕/主機/週邊)</option>
              <option value="NETWORK">網路連線問題</option>
              <option value="SOFTWARE">作業系統 / 軟體授權</option>
              <option value="OTHER">其他設施異常</option>
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="priority">緊急程度</label>
            <select
              id="priority"
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="LOW">低 (不影響常態教學/辦公)</option>
              <option value="MEDIUM">中 (一般維修排程)</option>
              <option value="HIGH">高 (影響進行中課程)</option>
              <option value="URGENT">緊急 (機房/重要伺服器)</option>
            </select>
          </div>
        </div>

        {/* 3. 問題詳細描述 */}
        <div className="input-group">
          <label htmlFor="description">問題詳細描述 <span style={{ color: 'red' }}>*</span></label>
          <textarea
            id="description"
            name="description"
            rows="4"
            placeholder="請盡可能詳述狀況（開機嗶嗶聲、特定錯誤代碼、發生前操作等）"
            value={formData.description}
            onChange={handleChange}
            disabled={loading}
            required
          />
        </div>

        {/* 4. 提交按鈕 */}
        <button
          type="submit"
          className="btn"
          style={{ width: '100%', padding: '12px' }}
          disabled={loading}
        >
          {loading ? '正在傳送工單...' : '送出報修申請'}
        </button>
      </form>
    </div>
  );
}

