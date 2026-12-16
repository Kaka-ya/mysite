import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconLaptop } from './Icons';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  if (!user) return null;

  const roleBadgeClass = {
    USER: 'badge-user',
    AGENT: 'badge-agent',
    ADMIN: 'badge-admin',
  }[user.role] || 'badge-user';

  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Link
          to="/dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 700,
            fontSize: '16px',
            textDecoration: 'none',
            color: 'var(--text-main)',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--primary-surface)',
              border: '1px solid var(--primary-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
            }}
          >
            <IconLaptop size={18} />
          </div>
          <span>校園電腦報修系統</span>
        </Link>
        <span className={`badge ${roleBadgeClass}`}>
          {user.role === 'ADMIN' ? '系統管理員' : user.role === 'AGENT' ? '維修技師' : '一般使用者'}
        </span>
      </div>

      <div className="nav-links">
        <Link to="/dashboard">儀表板</Link>
        <Link to="/tickets">我的工單</Link>

        {(user.role === 'AGENT' || user.role === 'ADMIN') && (
          <Link to="/agent/desk">維修工作台</Link>
        )}

        {user.role === 'ADMIN' && (
          <Link to="/admin/panel">後台管理</Link>
        )}

        <span style={{ color: 'var(--text-muted)', fontSize: '13px', marginLeft: '8px' }}>
          {user.name}
        </span>

        <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }}>
          登出
        </button>
      </div>
    </nav>
  );
}
