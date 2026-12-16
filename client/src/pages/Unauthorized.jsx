import React from 'react';
import { Link } from 'react-router-dom';
import { IconShield, IconArrowLeft } from '../components/Icons';

export default function Unauthorized() {
  return (
    <div style={{ maxWidth: '480px', margin: '80px auto', textAlign: 'center', padding: '0 16px' }}>
      <div className="card" style={{ padding: '36px 24px' }}>
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: 'var(--radius-xl)',
            backgroundColor: 'var(--danger-surface)',
            border: '1px solid var(--danger-border)',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <IconShield size={28} />
        </div>
        <h1 className="heading-4" style={{ color: 'var(--danger)', marginBottom: '8px' }}>
          403 存取權限不足
        </h1>
        <p className="body-5" style={{ color: 'var(--text-muted)', margin: '16px 0 24px', lineHeight: '1.6' }}>
          抱歉，您的帳號角色無權限存取此管理頁面。若有維修派工需求，請洽詢校園系統管理員。
        </p>
        <Link to="/" className="btn" style={{ padding: '10px 20px', fontSize: '14px' }}>
          <IconArrowLeft size={16} />
          返回系統首頁
        </Link>
      </div>
    </div>
  );
}
