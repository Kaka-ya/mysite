import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
    phone: '',
    role: 'USER',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await api.post('/auth/register', formData);
      if (res.token && res.user) {
        login(res.user, res.token);
        alert('註冊成功！即將前往儀表板');
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || '註冊失敗，請檢查輸入資料');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '40px auto', padding: '0 16px' }}>
      <div className="card">
        <h2 style={{ textAlign: 'center', marginBottom: '8px' }}>註冊新帳號</h2>
        <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '20px', fontSize: '14px' }}>
          建立校園報修帳號
        </p>

        {errorMsg && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>真實姓名 *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="王大明"
              required
            />
          </div>

          <div className="input-group">
            <label>電子郵件 (Email) *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="user@school.edu.tw"
              required
            />
          </div>

          <div className="input-group">
            <label>設定密碼 *</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="至少 6 位字元"
              required
            />
          </div>

          <div className="input-group">
            <label>所屬系所 / 處室</label>
            <input
              type="text"
              name="department"
              value={formData.department}
              onChange={handleChange}
              placeholder="例如: 資訊工程系、總務處"
            />
          </div>

          <div className="input-group">
            <label>聯絡電話 / 分機</label>
            <input
              type="text"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="例如: 0912-345-678 或 #1234"
            />
          </div>

          <div className="input-group">
            <label>註冊角色身份</label>
            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="USER">一般使用者 (學生/職員)</option>
              <option value="AGENT">維修工程師 (維運技術人員)</option>
              <option value="ADMIN">系統管理員 (全權限)</option>
            </select>
          </div>

          <button type="submit" className="btn" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
            {loading ? '送出中...' : '確認註冊'}
          </button>
        </form>

        <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px' }}>
          已有帳號？ <Link to="/login" style={{ color: '#2563eb' }}>返回登入</Link>
        </div>
      </div>
    </div>
  );
}

