import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

// 引入前台公開頁面
import Home from './pages/Home';
import ReportIssue from './pages/ReportIssue';
import PublicRepairs from './pages/PublicRepairs';
import AdminLogin from './pages/AdminLogin';

// 引入後台管理與傳統頁面
import AdminPanel from './pages/AdminPanel';
import Unauthorized from './pages/Unauthorized';

/**
 * 全域錯誤邊界元件 (防止任何非預期例外導致整頁白屏消失)
 */
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ maxWidth: '480px', margin: '80px auto', textAlign: 'center', padding: '0 20px' }}>
          <div className="card" style={{ padding: '36px 24px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
            <h2 style={{ color: '#172554', fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>
              頁面載入遇到問題
            </h2>
            <p style={{ color: '#64748B', fontSize: '14px', margin: '12px 0 24px', lineHeight: '1.6' }}>
              系統已自動保護，請點擊下方按鈕重新載入首頁。
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/';
              }}
              className="btn btn-primary"
              style={{ padding: '10px 24px', borderRadius: '8px', cursor: 'pointer' }}
            >
              重新整理並返回首頁
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        {/* 全域包裹 AuthProvider 提供認證與角色共享狀態 */}
        <AuthProvider>
          <Routes>
            {/* ========================================================= */}
            {/* 一、一般使用者端公開路由 (完全不需要登入) */}
            {/* ========================================================= */}
            {/* 系統首頁：三大獨立選項 (故障報修、查看維修情況、後台人員登入) */}
            <Route path="/" element={<Home />} />

            {/* 1. 故障報修 (含 QR Code 掃碼報修與一般手動報修) */}
            <Route path="/report" element={<ReportIssue />} />
            <Route path="/repair" element={<ReportIssue />} />

            {/* 2. 查看電腦維修情況 (公開唯讀查詢最近一個月工單) */}
            <Route path="/repairs" element={<PublicRepairs />} />
            <Route path="/status" element={<PublicRepairs />} />

            {/* 3. 後台管理人員獨立登入入口 */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/login" element={<AdminLogin />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* ========================================================= */}
            {/* 二、後台管理端受保護路由 (限維修工程師 AGENT 與系統管理員 ADMIN) */}
            {/* 未登入或一般使用者 (USER) 均不可存取 */}
            {/* ========================================================= */}
            <Route element={<ProtectedRoute allowedRoles={['AGENT', 'ADMIN']} />}>
              <Route path="/admin/dashboard" element={<AdminPanel />} />
              <Route path="/admin/panel" element={<AdminPanel />} />
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/agent/desk" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
            </Route>

            {/* 404 找不到頁面 */}
            <Route
              path="*"
              element={
                <div style={{ maxWidth: '440px', margin: '80px auto', textAlign: 'center', padding: '0 16px' }}>
                  <div className="card" style={{ padding: '36px 24px' }}>
                    <h2 className="heading-4" style={{ color: 'var(--text-main)', marginBottom: '8px' }}>404 找不到頁面</h2>
                    <p className="body-5" style={{ color: 'var(--text-muted)', margin: '12px 0 24px', lineHeight: '1.6' }}>您所請求的頁面不存在或已被移動。</p>
                    <a href="/" className="btn" style={{ textDecoration: 'none', padding: '10px 20px' }}>返回系統首頁</a>
                  </div>
                </div>
              }
            />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
