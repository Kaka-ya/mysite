import React from 'react';
import { Link } from 'react-router-dom';
import {
  IconArrowRight,
  IconClipboardList,
  IconMonitor,
  IconSettings,
  IconWrench,
} from '../components/Icons';

// =============================================================================
// 現有三大功能入口資料配置 (嚴格保留原有的目標路由、文字說明與跳轉行為)
// =============================================================================
const existingEntryCards = [
  {
    title: '故障報修',
    description: '設備故障單。',
    to: '/report',
    icon: IconWrench,
    action: '前往報修',
  },
  {
    title: '維修情況',
    description: '即時維修進度查詢。',
    to: '/repairs',
    icon: IconClipboardList,
    action: '查看進度',
  },
  {
    title: '管理人員',
    description: '管理設備、報修單與統計。',
    to: '/admin/login',
    icon: IconSettings,
    action: '登入後台',
  },
];

/**
 * 預設功能入口卡片組件 (作為 Slot 的預設內容)
 */
function DefaultEntryCards() {
  return (
    <>
      {existingEntryCards.map(({ title, description, to, icon: Icon, action }) => (
        <Link
          key={to}
          to={to}
          className="pc-entry-card"
          aria-label={`前往 ${title}`}
        >
          <span className="pc-entry-card-icon-wrap" aria-hidden="true">
            <Icon size={20} />
          </span>
          <div className="pc-entry-card-info">
            <h2 className="pc-entry-card-title">{title}</h2>
            <p className="pc-entry-card-desc">{description}</p>
          </div>
          <span className="pc-entry-card-action">
            <span>{action}</span>
            <IconArrowRight size={16} />
          </span>
        </Link>
      ))}
    </>
  );
}

/**
 * 電腦報修系統首頁 (乾淨簡潔的極簡扁平風格)
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.slot] - 自訂功能入口組件插槽 (若無提供則渲染既有的三個功能卡片)
 */
export default function Home({ slot }) {
  return (
    <div className="pc-page-wrapper">
      {/* 1. Header 導覽列 */}
      <header className="pc-header">
        <div className="pc-header-container">
          <Link to="/" className="pc-brand" aria-label="返回電腦報修系統首頁">
            <span className="pc-brand-icon" aria-hidden="true">
              <IconMonitor size={20} />
            </span>
            <span className="pc-brand-name">電腦報修系統</span>
          </Link>

          <nav className="pc-nav" aria-label="主要導覽">
            <Link to="/" className="pc-nav-link active" aria-current="page">
              首頁
            </Link>
            <Link to="/report" className="pc-nav-link">
              故障報修
            </Link>
            <Link to="/repairs" className="pc-nav-link">
              維修情況
            </Link>
            <Link to="/admin/login" className="pc-nav-link">
              管理人員
            </Link>
          </nav>
        </div>
      </header>

      {/* 2. Main 主內容區 (置中極簡排版：系統標題與三大功能入口) */}
      <main className="pc-hero-section">
        <div className="pc-hero-container">
          <section className="pc-hero-header" aria-labelledby="home-title">
            <h1 id="home-title" className="pc-hero-title">
              電腦報修系統
            </h1>
            <p className="pc-hero-desc">
              設備報修，即時追蹤維修進度
            </p>
          </section>

          <section className="pc-cards-container" aria-label="服務選擇入口">
            {slot ? slot : <DefaultEntryCards />}
          </section>
        </div>
      </main>

      {/* 3. Footer 頁尾 */}
      <footer className="pc-footer">
        <div className="pc-footer-container">
          <span className="pc-footer-left">校園電腦設備故障報修與維修管理系統 · IT Services</span>
          <span className="pc-footer-right">© 2026 Campus IT Maintenance</span>
        </div>
      </footer>
    </div>
  );
}
