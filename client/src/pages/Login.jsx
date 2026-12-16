import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.token && res.user) {
        login(res.user, res.token);
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || '登入失敗，請確認帳號密碼');
    } finally {
      setLoading(false);
    }
  };

  // 快捷填入測試帳號
  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
  };

  // 呼叫後端一鍵初始化種子測試帳號
  const handleSeedAccounts = async () => {
    try {
      setLoading(true);
      const res = await api.post('/auth/seed');
      alert(res.message || '預設測試帳號已生成！');
    } catch (err) {
      alert('生成失敗，請確認後端資料庫是否已連線啟動');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '420px', margin: '60px auto', padding: '0 16px' }}>
      <div className="card">
        <h2 style={{ textAlign: 'center', marginBottom: '8px' }}>校園報修系統 登入</h2>
        <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '24px', fontSize: '14px' }}>
          請登入以提交或處理電腦報修工單
        </p>

        {errorMsg && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>電子郵件 (Email)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="例如: student@school.edu.tw"
              required
            />
          </div>

          <div className="input-group">
            <label>密碼 (Password)</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="請輸入密碼"
              required
            />
          </div>

          <button type="submit" className="btn" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
            {loading ? '登入中...' : '立即登入'}
          </button>
        </form>

        <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px' }}>
          還沒有帳號？ <Link to="/register" style={{ color: '#2563eb' }}>前往註冊</Link>
        </div>

        <hr style={{ margin: '24px 0', borderColor: '#e2e8f0' }} />

        <div style={{ fontSize: '13px', color: '#64748b' }}>
          <strong>🚀 快速測試登入 (點選代入帳密):</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '6px' }}
              onClick={() => fillDemoAccount('admin@school.edu.tw')}
            >
              👑 管理員 (admin@school.edu.tw)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '6px' }}
              onClick={() => fillDemoAccount('agent@school.edu.tw')}
            >
              🔧 維修技師 (agent@school.edu.tw)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '6px' }}
              onClick={() => fillDemoAccount('student@school.edu.tw')}
            >
              🎓 一般學生 (student@school.edu.tw)
            </button>
          </div>

          <button
            type="button"
            onClick={handleSeedAccounts}
            style={{ width: '100%', marginTop: '12px', background: 'transparent', border: '1px dashed #94a3b8', color: '#475569', padding: '6px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
          >
            🌱 一鍵在資料庫生成上述 3 組測試帳號
          </button>
        </div>
      </div>
    </div>
  );
}

