import React, { useState } from 'react';
import { useNavigate, Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import {
  IconShield,
  IconKey,
  IconLaptop,
  IconArrowLeft,
  IconAlertTriangle
} from '../components/Icons';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // 決定登入成功後的導向目標（僅允許站內相對路徑）
  const rawRedirect = searchParams.get('redirect') || location.state?.from?.pathname || '/admin/dashboard';
  const redirectTarget =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && rawRedirect !== '/admin/login' && rawRedirect !== '/login'
      ? rawRedirect
      : '/admin/dashboard';

  // 若 sessionStorage 已有有效管理員登入狀態，進入登入頁時直接自動導向後台
  if (!authLoading && isAuthenticated && isAdmin) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.token && res.user) {
        if (res.user.role !== 'ADMIN' && res.user.role !== 'AGENT') {
          setErrorMsg('權限不足：您是一般使用者身分，此入口僅供維修工程師與管理人員登入。');
          return;
        }

        login(res.user, res.token);
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || '登入失敗，請確認管理員帳號密碼');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell admin-login-page" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-color)', display: 'flex', flexDirection: 'column' }}>
      {/* 頂部簡易標題列 */}
      <header
        style={{
          background: 'var(--surface-base)',
          borderBottom: '1px solid var(--border)',
          padding: '16px 24px',
        }}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                backgroundColor: 'var(--purple-surface)',
                border: '1px solid var(--purple-border)',
                color: 'var(--purple)',
                textDecoration: 'none',
              }}
            >
              <IconLaptop size={20} />
            </Link>
            <div>
              <h1 className="title-2" style={{ margin: 0, color: 'var(--text-main)', fontWeight: 700 }}>
                校園電腦報修系統
              </h1>
              <p className="caption-5" style={{ margin: 0, color: 'var(--text-muted)' }}>
                後台管理人員專用登入
              </p>
            </div>
          </div>
          <Link to="/" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>
            <IconArrowLeft size={15} />
            返回系統首頁
          </Link>
        </div>
      </header>

      {/* 登入卡片主體 */}
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 16px 64px' }}>
        <div className="card" style={{ maxWidth: '420px', width: '100%', padding: '40px 32px 32px', margin: 0 }}>
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: 'var(--radius-xl)',
                backgroundColor: 'var(--purple-surface)',
                border: '1px solid var(--purple-border)',
                color: 'var(--purple)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <IconShield size={28} />
            </div>
            <h2 className="heading-5" style={{ color: 'var(--text-main)', marginBottom: '6px' }}>
              後台管理人員登入
            </h2>
            <p className="body-6" style={{ color: 'var(--text-muted)' }}>
              限資訊維修工程師與系統管理人員使用
            </p>
          </div>

          {errorMsg && (
            <div
              style={{
                backgroundColor: 'var(--danger-surface)',
                color: 'var(--danger)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-lg)',
                marginBottom: '20px',
                fontSize: '13px',
                lineHeight: '1.5',
                border: '1px solid var(--danger-border)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
              }}
            >
              <IconAlertTriangle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>管理員帳號 (Email)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="請輸入管理員電子信箱"
                required
                className="form-input"
              />
            </div>

            <div className="input-group">
              <label>登入密碼 (Password)</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="請輸入後台管理密碼"
                required
                className="form-input"
              />
            </div>

            <button
              type="submit"
              className="btn btn-purple"
              disabled={loading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '15px',
                fontWeight: 600,
                marginTop: '8px',
              }}
            >
              <IconKey size={17} />
              {loading ? '身分驗證中...' : '登入後台管理系統'}
            </button>
          </form>

          <div style={{ marginTop: '20px', paddingTop: '4px', textAlign: 'center' }}>
            <Link to="/" className="caption-2" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
              ← 返回系統前台首頁
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
