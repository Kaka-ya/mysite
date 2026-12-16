import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import QRCode from 'qrcode';
import {
  IconLaptop,
  IconShield,
  IconWrench,
  IconTag,
  IconPlus,
  IconFileText,
  IconSearch,
  IconCheckCircle,
  IconClock,
  IconAlertTriangle,
  IconQrCode,
  IconX,
  IconUser,
  IconRefresh,
  IconArrowLeft,
  IconUpload
} from '../components/Icons';

export default function AdminPanel() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // 目前使用中的管理模組頁籤
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  // 各模組資料狀態
  const [analytics, setAnalytics] = useState(null);
  const [assets, setAssets] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // 1. 設備管理相關狀態
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetForm, setAssetForm] = useState({
    assetTag: '',
    name: '教學主機',
    classroom: '電資大樓 302',
    seatNumber: '',
    ipAddress: '',
    status: 'NORMAL',
    specInfo: 'i7-13700 / 32G / RTX 4060',
  });
  const [assetSearch, setAssetSearch] = useState('');

  // 設備 QR Code 產生彈窗
  const [qrModalAsset, setQrModalAsset] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // 2. 維修工單管理狀態
  const [ticketStatusFilter, setTicketStatusFilter] = useState('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [noteContent, setNoteContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(true);

  // 3. 維修紀錄管理狀態
  const [historyFilter, setHistoryFilter] = useState({
    assetId: '',
    status: 'RESOLVED',
    search: '',
    startDate: '',
    endDate: '',
  });

  // 4. 管理人員管理狀態
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    email: '',
    name: '',
    department: '資訊中心維護組',
    phone: '',
    role: 'AGENT',
    password: '',
  });

  // 載入儀表板大盤
  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/admin/analytics');
      setAnalytics(res.analytics);
    } catch (err) {
      console.error('取得大盤統計失敗:', err);
    }
  };

  // 載入設備清單
  const fetchAssets = async () => {
    try {
      const url = assetSearch ? `/admin/assets?search=${encodeURIComponent(assetSearch)}` : '/admin/assets';
      const res = await api.get(url);
      setAssets(res.assets || []);
    } catch (err) {
      console.error('取得設備清單失敗:', err);
    }
  };

  // 載入全校工單
  const fetchTickets = async () => {
    try {
      const res = await api.get('/admin/tickets');
      setTickets(res.tickets || []);
    } catch (err) {
      console.error('取得工單清單失敗:', err);
    }
  };

  // 載入維修技師清單
  const fetchTechnicians = async () => {
    try {
      const res = await api.get('/admin/technicians');
      setTechnicians(res.technicians || []);
    } catch (err) {
      console.error('取得維修人員清單失敗:', err);
    }
  };

  // 載入歷史維修紀錄
  const fetchHistory = async () => {
    try {
      const params = new URLSearchParams();
      if (historyFilter.status) params.append('status', historyFilter.status);
      if (historyFilter.assetId) params.append('assetId', historyFilter.assetId);
      if (historyFilter.search) params.append('search', historyFilter.search);
      if (historyFilter.startDate) params.append('startDate', historyFilter.startDate);
      if (historyFilter.endDate) params.append('endDate', historyFilter.endDate);

      const res = await api.get(`/admin/history?${params.toString()}`);
      setHistoryRecords(res.tickets || []);
    } catch (err) {
      console.error('取得維修歷史失敗:', err);
    }
  };

  // 載入系統使用者
  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setUsersList(res.users || []);
    } catch (err) {
      console.error('取得管理人員清單失敗:', err);
    }
  };

  useEffect(() => {
    const loadCurrentTab = async () => {
      setLoading(true);
      fetchTechnicians();

      if (activeTab === 'dashboard') await fetchAnalytics();
      if (activeTab === 'assets') await fetchAssets();
      if (activeTab === 'tickets') await fetchTickets();
      if (activeTab === 'history') await fetchHistory();
      if (activeTab === 'users' && user?.role === 'ADMIN') await fetchUsers();

      setLoading(false);
    };

    loadCurrentTab();
  }, [activeTab]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  // =========================================================================
  // 設備管理操作
  // =========================================================================
  const openNewAssetModal = () => {
    setEditingAsset(null);
    setAssetForm({
      assetTag: '',
      name: '教學主機',
      classroom: '電資大樓 302',
      seatNumber: '',
      ipAddress: '',
      status: 'NORMAL',
      specInfo: 'i7-13700 / 32G / RTX 4060',
    });
    setShowAssetModal(true);
  };

  const openEditAssetModal = (asset) => {
    setEditingAsset(asset);
    setAssetForm({
      assetTag: asset.assetTag,
      name: asset.name,
      classroom: asset.classroom,
      seatNumber: asset.seatNumber,
      ipAddress: asset.ipAddress || '',
      status: asset.status,
      specInfo: asset.specInfo || '',
    });
    setShowAssetModal(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    try {
      if (editingAsset) {
        await api.patch(`/admin/assets/${editingAsset.id}`, assetForm);
        alert(`設備 [${assetForm.assetTag}] 已更新！`);
      } else {
        await api.post('/admin/assets', assetForm);
        alert(`設備 [${assetForm.assetTag}] 已成功新增！`);
      }
      setShowAssetModal(false);
      fetchAssets();
    } catch (err) {
      alert('儲存失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleToggleAssetStatus = async (assetId, newStatus) => {
    try {
      await api.patch(`/admin/assets/${assetId}`, { status: newStatus });
      fetchAssets();
    } catch (err) {
      alert('狀態變更失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteAsset = async (assetId, tag) => {
    if (!window.confirm(`確定要報廢或刪除設備 [${tag}] 嗎？此動作不可逆。`)) return;
    try {
      await api.delete(`/admin/assets/${assetId}`);
      alert(`設備 [${tag}] 已刪除`);
      fetchAssets();
    } catch (err) {
      alert('刪除失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSeedAssets = async () => {
    try {
      const res = await api.post('/admin/assets/seed');
      alert(res.message);
      fetchAssets();
    } catch (err) {
      alert('示範設備生成失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleGenerateQr = async (asset) => {
    setQrModalAsset(asset);
    try {
      const reportUrl = `${window.location.origin}/report?tag=${encodeURIComponent(asset.assetTag)}`;
      const url = await QRCode.toDataURL(reportUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('QR Code 產生失敗:', err);
      alert('QR Code 產生失敗');
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl || !qrModalAsset) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QRCode-${qrModalAsset.assetTag}.png`;
    a.click();
  };

  const handlePrintQr = () => {
    const printWindow = window.open('', '_blank', 'width=600,height=600');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>設備標籤 - ${qrModalAsset.assetTag}</title>
          <style>
            body { font-family: sans-serif; text-align: center; padding: 20px; }
            .tag-card { border: 2px solid #000; padding: 16px; width: 300px; margin: 0 auto; border-radius: 8px; }
            img { width: 220px; height: 220px; }
            h2 { margin: 8px 0; font-size: 18px; }
            p { margin: 4px 0; font-size: 13px; color: #333; }
          </style>
        </head>
        <body>
          <div class="tag-card">
            <h2>校園電腦設備報修標籤</h2>
            <img src="${qrDataUrl}" />
            <h2>${qrModalAsset.assetTag}</h2>
            <p><strong>設備名稱：</strong>${qrModalAsset.name}</p>
            <p><strong>地點位置：</strong>${qrModalAsset.classroom} (${qrModalAsset.seatNumber})</p>
            <p style="font-size: 11px; color: #666; margin-top: 8px;">手機掃描 QR Code 即可快速線上報修</p>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // =========================================================================
  // 維修工單管理操作
  // =========================================================================
  const handleUpdateTicketStatus = async (ticketId, status) => {
    try {
      await api.patch(`/admin/tickets/${ticketId}/status`, { status });
      if (selectedTicket && selectedTicket.id === ticketId) {
        setSelectedTicket({ ...selectedTicket, status });
      }
      fetchTickets();
      if (activeTab === 'dashboard') fetchAnalytics();
    } catch (err) {
      alert('更新工單狀態失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAssignTicket = async (ticketId, assigneeId) => {
    try {
      await api.patch(`/admin/tickets/${ticketId}/assign`, { assigneeId });
      alert('已成功派案給指定工程師！');
      fetchTickets();
      if (selectedTicket && selectedTicket.id === ticketId) {
        const updated = await api.get(`/tickets/${ticketId}`);
        setSelectedTicket(updated.ticket);
      }
    } catch (err) {
      alert('指派失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAddTicketNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim() || !selectedTicket) return;

    try {
      await api.post(`/tickets/${selectedTicket.id}/notes`, {
        content: noteContent.trim(),
        isInternal: isInternalNote,
      });
      setNoteContent('');
      const updated = await api.get(`/tickets/${selectedTicket.id}`);
      setSelectedTicket(updated.ticket);
      fetchTickets();
    } catch (err) {
      alert('新增備忘失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    if (!window.confirm(`確定要刪除工單 #${ticketId} 嗎？此操作不可逆。`)) return;
    try {
      await api.delete(`/admin/tickets/${ticketId}`);
      if (selectedTicket?.id === ticketId) setSelectedTicket(null);
      fetchTickets();
      if (activeTab === 'dashboard') fetchAnalytics();
    } catch (err) {
      alert('刪除失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  // =========================================================================
  // 管理人員管理
  // =========================================================================
  const openNewUserModal = () => {
    setEditingUser(null);
    setUserForm({
      email: '',
      name: '',
      department: '資訊中心維護組',
      phone: '',
      role: 'AGENT',
      password: '',
    });
    setShowUserModal(true);
  };

  const openEditUserModal = (u) => {
    setEditingUser(u);
    setUserForm({
      email: u.email,
      name: u.name,
      department: u.department || '',
      phone: u.phone || '',
      role: u.role,
      password: '',
    });
    setShowUserModal(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.patch(`/admin/users/${editingUser.id}`, userForm);
        alert(`使用者 [${userForm.name}] 資料已更新！`);
      } else {
        await api.post('/admin/users', userForm);
        alert(`管理人員 [${userForm.name}] 帳號已建立！`);
      }
      setShowUserModal(false);
      fetchUsers();
    } catch (err) {
      alert('儲存失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (!window.confirm(`確定要刪除管理人員帳號 [${name}] 嗎？`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      alert(`使用者 [${name}] 已刪除`);
      fetchUsers();
    } catch (err) {
      alert('刪除失敗: ' + (err.response?.data?.message || err.message));
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  // 計算維修工單篩選結果
  const filteredTickets = tickets.filter((t) => {
    if (ticketStatusFilter === 'OPEN' && t.status !== 'OPEN') return false;
    if (ticketStatusFilter === 'IN_PROGRESS' && t.status !== 'IN_PROGRESS') return false;
    if (ticketStatusFilter === 'RESOLVED' && t.status !== 'RESOLVED' && t.status !== 'CLOSED') return false;

    if (ticketSearch.trim()) {
      const q = ticketSearch.trim().toLowerCase();
      const matchId = t.id.toString().includes(q);
      const matchTitle = (t.title || '').toLowerCase().includes(q);
      const matchLoc = (t.location || '').toLowerCase().includes(q);
      const matchTag = (t.asset?.assetTag || '').toLowerCase().includes(q);
      const matchCreator = (t.creator?.name || '').toLowerCase().includes(q);
      const matchAssignee = (t.assignee?.name || '').toLowerCase().includes(q);
      return matchId || matchTitle || matchLoc || matchTag || matchCreator || matchAssignee;
    }
    return true;
  });

  return (
    <div className="page-shell admin-page" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-color)', display: 'flex', flexDirection: 'column' }}>
      {/* 頂部管理導覽列 */}
      <header
        style={{
          background: 'var(--surface-base)',
          borderBottom: '1px solid var(--border)',
          padding: '14px 24px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ maxWidth: '1320px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--purple-surface)',
                border: '1px solid var(--purple-border)',
                color: 'var(--purple)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconShield size={20} />
            </div>
            <div>
              <h1 className="title-2" style={{ margin: 0, color: 'var(--text-main)', fontWeight: 700 }}>
                後台維修管理系統
              </h1>
              <div className="caption-5" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>登入者：{user?.name}</span>
                <span>•</span>
                <span className={`badge ${user?.role === 'ADMIN' ? 'badge-admin' : 'badge-agent'}`}>
                  {user?.role === 'ADMIN' ? '系統管理員' : '維修技師'}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link to="/" className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: '13px' }}>
              <IconLaptop size={15} />
              功能首頁
            </Link>
            <Link to="/repairs" className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: '13px' }}>
              <IconSearch size={15} />
              公開查詢端
            </Link>
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: '13px' }}>
              登出
            </button>
          </div>
        </div>
      </header>

      {/* 主體工作區 */}
      <div style={{ maxWidth: '1320px', width: '100%', margin: '0 auto', padding: '24px 16px 64px', flex: 1 }}>
        {/* 五大管理模組導航頁籤 (Segmented Switcher) */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '24px',
            paddingBottom: '8px',
            overflowX: 'auto',
          }}
        >
          <button
            className={`btn ${activeTab === 'dashboard' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('dashboard')}
            style={{ padding: '9px 16px', fontSize: '14px' }}
          >
            <IconLaptop size={16} />
            系統儀表板
          </button>

          <button
            className={`btn ${activeTab === 'assets' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('assets')}
            style={{ padding: '9px 16px', fontSize: '14px' }}
          >
            <IconQrCode size={16} />
            設備管理
          </button>

          <button
            className={`btn ${activeTab === 'tickets' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('tickets')}
            style={{ padding: '9px 16px', fontSize: '14px' }}
          >
            <IconFileText size={16} />
            維修工單管理
          </button>

          <button
            className={`btn ${activeTab === 'history' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('history')}
            style={{ padding: '9px 16px', fontSize: '14px' }}
          >
            <IconClock size={16} />
            維修紀錄管理
          </button>

          {user?.role === 'ADMIN' && (
            <button
              className={`btn ${activeTab === 'users' ? '' : 'btn-secondary'}`}
              onClick={() => setActiveTab('users')}
              style={{ padding: '9px 16px', fontSize: '14px' }}
            >
              <IconUser size={16} />
              人員帳號管理
            </button>
          )}
        </div>

        {/* 載入中狀態 */}
        {loading && (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
              <IconRefresh size={28} className="animate-spin" color="var(--primary)" />
            </div>
            <div className="body-4">資料載入中，請稍候...</div>
          </div>
        )}

        {/* =================================================================== */}
        {/* 模組 5: 後台首頁 / 儀表板 (Dashboard) */}
        {/* =================================================================== */}
        {!loading && activeTab === 'dashboard' && analytics && (
          <div>
            {/* 統計指標卡片 (Skill B4: No single-sided border, Flat surface) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              <div className="card" style={{ padding: '20px', margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="caption-2" style={{ color: 'var(--text-muted)' }}>納管設備總數</span>
                  <div style={{ padding: '6px', borderRadius: 'var(--radius-md)', background: 'var(--primary-surface)', color: 'var(--primary)' }}>
                    <IconLaptop size={18} />
                  </div>
                </div>
                <div className="heading-4 font-mono" style={{ color: 'var(--text-main)', marginTop: '12px', fontWeight: 700 }}>
                  {analytics.summary.totalAssets} <span className="caption-2" style={{ color: 'var(--text-muted)' }}>台</span>
                </div>
              </div>

              <div className="card" style={{ padding: '20px', margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="caption-2" style={{ color: 'var(--text-muted)' }}>待維修工單 (OPEN)</span>
                  <div style={{ padding: '6px', borderRadius: 'var(--radius-md)', background: 'var(--danger-surface)', color: 'var(--danger)' }}>
                    <IconAlertTriangle size={18} />
                  </div>
                </div>
                <div className="heading-4 font-mono" style={{ color: 'var(--danger)', marginTop: '12px', fontWeight: 700 }}>
                  {analytics.summary.openTickets} <span className="caption-2" style={{ color: 'var(--text-muted)' }}>件</span>
                </div>
              </div>

              <div className="card" style={{ padding: '20px', margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="caption-2" style={{ color: 'var(--text-muted)' }}>維修中工單 (IN_PROGRESS)</span>
                  <div style={{ padding: '6px', borderRadius: 'var(--radius-md)', background: 'var(--warning-surface)', color: 'var(--warning)' }}>
                    <IconWrench size={18} />
                  </div>
                </div>
                <div className="heading-4 font-mono" style={{ color: 'var(--warning)', marginTop: '12px', fontWeight: 700 }}>
                  {analytics.summary.inProgressTickets} <span className="caption-2" style={{ color: 'var(--text-muted)' }}>件</span>
                </div>
              </div>

              <div className="card" style={{ padding: '20px', margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="caption-2" style={{ color: 'var(--text-muted)' }}>已完修 / 結案工單</span>
                  <div style={{ padding: '6px', borderRadius: 'var(--radius-md)', background: 'var(--success-surface)', color: 'var(--success)' }}>
                    <IconCheckCircle size={18} />
                  </div>
                </div>
                <div className="heading-4 font-mono" style={{ color: 'var(--success)', marginTop: '12px', fontWeight: 700 }}>
                  {analytics.summary.resolvedTickets + analytics.summary.closedTickets} <span className="caption-2" style={{ color: 'var(--text-muted)' }}>件</span>
                </div>
              </div>

              <div className="card" style={{ padding: '20px', margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="caption-2" style={{ color: 'var(--text-muted)' }}>全校機台妥善率</span>
                  <div style={{ padding: '6px', borderRadius: 'var(--radius-md)', background: 'var(--purple-surface)', color: 'var(--purple)' }}>
                    <IconShield size={18} />
                  </div>
                </div>
                <div className="heading-4 font-mono" style={{ color: 'var(--purple)', marginTop: '12px', fontWeight: 700 }}>
                  {analytics.summary.availabilityRate}
                </div>
              </div>
            </div>

            {/* 近期報修動態與教室排行 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 className="title-3" style={{ margin: 0, fontWeight: 700 }}>
                    近期報修動態
                  </h3>
                  <button onClick={() => setActiveTab('tickets')} className="btn btn-secondary" style={{ fontSize: '12px', padding: '4px 10px' }}>
                    全部工單 →
                  </button>
                </div>

                {!analytics.recentTickets || analytics.recentTickets.length === 0 ? (
                  <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    目前無近期工單
                  </div>
                ) : (
                  <div className="table-responsive" style={{ border: 'none', borderRadius: 0 }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>工單號</th>
                          <th>問題簡述</th>
                          <th>地點/設備</th>
                          <th>狀態</th>
                          <th>時間</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.recentTickets.map((t) => (
                          <tr key={t.id}>
                            <td><span className="font-mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>#{t.id}</span></td>
                            <td style={{ fontWeight: 600 }}>{t.title}</td>
                            <td style={{ fontSize: '12px' }}>{t.asset?.assetTag || t.location}</td>
                            <td><span className={`badge badge-${t.status.toLowerCase()}`}>{t.status}</span></td>
                            <td className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(t.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                  <h3 className="title-3" style={{ margin: 0, fontWeight: 700 }}>
                    故障報修熱點教室排行
                  </h3>
                </div>

                {analytics.topBreakdownLocations.length === 0 ? (
                  <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    暫無故障報修統計
                  </div>
                ) : (
                  <div className="table-responsive" style={{ border: 'none', borderRadius: 0 }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th style={{ width: '80px' }}>排行</th>
                          <th>教室 / 地點</th>
                          <th style={{ width: '120px' }}>報修次數</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.topBreakdownLocations.map((item, idx) => (
                          <tr key={idx}>
                            <td><span className="font-mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>#{idx + 1}</span></td>
                            <td><strong>{item.location}</strong></td>
                            <td><span className="badge badge-high">{item.count} 次</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* 模組 1: 設備管理 (Asset Management) */}
        {/* =================================================================== */}
        {!loading && activeTab === 'assets' && (
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <h3 className="title-1" style={{ margin: 0, fontWeight: 700 }}>
                  電腦設備資產清冊 ({assets.length} 台)
                </h3>
                <p className="caption-4" style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  管理設備編號、教室機位與硬體規格，支援為每台機台產生與列印報修專屬 QR Code
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {user?.role === 'ADMIN' && (
                  <button className="btn btn-secondary" onClick={handleSeedAssets} style={{ fontSize: '13px' }}>
                    一鍵匯入示範機台
                  </button>
                )}
                <button className="btn" onClick={openNewAssetModal} style={{ fontSize: '13px' }}>
                  <IconPlus size={15} />
                  新增設備機台
                </button>
              </div>
            </div>

            {/* 搜尋與篩選 */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <input
                type="text"
                placeholder="搜尋設備標籤、名稱、教室或機位..."
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                className="form-input font-mono"
                style={{ flex: 1, fontSize: '14px' }}
              />
              <button onClick={fetchAssets} className="btn btn-secondary" style={{ fontSize: '14px', padding: '8px 18px' }}>
                <IconSearch size={15} />
                搜尋
              </button>
            </div>

            {assets.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                目前尚無設備資料，點選右上角「新增設備機台」或「一鍵匯入示範機台」進行建立。
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>設備編號</th>
                      <th>設備名稱</th>
                      <th>教室與機位</th>
                      <th>IP 位址</th>
                      <th>硬體規格</th>
                      <th>運作狀態</th>
                      <th>專屬標籤</th>
                      <th>管理操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((a) => (
                      <tr key={a.id}>
                        <td><span className="font-mono badge" style={{ background: 'var(--surface-subtle)', color: 'var(--text-main)' }}>{a.assetTag}</span></td>
                        <td><strong>{a.name}</strong></td>
                        <td style={{ fontSize: '13px' }}>{a.classroom} {a.seatNumber}</td>
                        <td className="font-mono" style={{ fontSize: '12px' }}>{a.ipAddress || '-'}</td>
                        <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{a.specInfo || '-'}</td>
                        <td>
                          {a.status === 'NORMAL' && <span className="badge badge-normal">正常運作</span>}
                          {a.status === 'FAULTY' && <span className="badge badge-faulty">故障中</span>}
                          {a.status === 'MAINTENANCE' && <span className="badge badge-maintenance">維護中</span>}
                        </td>
                        <td>
                          <button
                            onClick={() => handleGenerateQr(a)}
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '12px' }}
                          >
                            <IconQrCode size={14} color="var(--primary)" />
                            產生 QR
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              onClick={() => openEditAssetModal(a)}
                              className="btn btn-secondary"
                              style={{ padding: '3px 8px', fontSize: '12px' }}
                            >
                              編輯
                            </button>
                            {a.status !== 'NORMAL' ? (
                              <button
                                onClick={() => handleToggleAssetStatus(a.id, 'NORMAL')}
                                className="btn btn-success"
                                style={{ padding: '3px 8px', fontSize: '12px' }}
                              >
                                設正常
                              </button>
                            ) : (
                              <button
                                onClick={() => handleToggleAssetStatus(a.id, 'FAULTY')}
                                className="btn btn-danger"
                                style={{ padding: '3px 8px', fontSize: '12px' }}
                              >
                                標故障
                              </button>
                            )}
                            {user?.role === 'ADMIN' && (
                              <button
                                onClick={() => handleDeleteAsset(a.id, a.assetTag)}
                                className="btn btn-secondary"
                                style={{ padding: '3px 8px', fontSize: '12px', color: 'var(--danger)' }}
                              >
                                刪除
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* 模組 2: 維修工單管理 (Ticket Operations) */}
        {/* =================================================================== */}
        {!loading && activeTab === 'tickets' && (
          <div style={{ display: 'grid', gridTemplateColumns: selectedTicket ? '1.2fr 1fr' : '1fr', gap: '20px' }}>
            {/* 左側：工單清單與狀態過濾 */}
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                  維修工單調度 ({filteredTickets.length} 件)
                </h3>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className={`btn ${ticketStatusFilter === 'ALL' ? '' : 'btn-secondary'}`}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                    onClick={() => setTicketStatusFilter('ALL')}
                  >
                    全部
                  </button>
                  <button
                    className={`btn ${ticketStatusFilter === 'OPEN' ? '' : 'btn-secondary'}`}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                    onClick={() => setTicketStatusFilter('OPEN')}
                  >
                    待維修
                  </button>
                  <button
                    className={`btn ${ticketStatusFilter === 'IN_PROGRESS' ? '' : 'btn-secondary'}`}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                    onClick={() => setTicketStatusFilter('IN_PROGRESS')}
                  >
                    維修中
                  </button>
                  <button
                    className={`btn ${ticketStatusFilter === 'RESOLVED' ? '' : 'btn-secondary'}`}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                    onClick={() => setTicketStatusFilter('RESOLVED')}
                  >
                    維修完
                  </button>
                </div>
              </div>

              {/* 搜尋欄 */}
              <div style={{ marginBottom: '16px' }}>
                <input
                  type="text"
                  placeholder="搜尋工單號、標題、設備編號、地點或人員..."
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '13px', padding: '8px 12px' }}
                />
              </div>

              {filteredTickets.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  目前無符合條件之工單
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>工單號</th>
                        <th>標題</th>
                        <th>地點/設備</th>
                        <th>提報人</th>
                        <th>技師</th>
                        <th>狀態</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTickets.map((t) => (
                        <tr key={t.id} style={{ background: selectedTicket?.id === t.id ? 'var(--primary-surface)' : 'transparent' }}>
                          <td><span className="font-mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>#{t.id}</span></td>
                          <td>
                            <strong style={{ color: 'var(--text-main)' }}>{t.title}</strong>
                            <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{formatDate(t.createdAt)}</div>
                          </td>
                          <td style={{ fontSize: '12px' }}>{t.location}</td>
                          <td style={{ fontSize: '12px' }}>{t.creator?.name || '訪客'}</td>
                          <td style={{ fontSize: '12px' }}>
                            {t.assignee ? (
                              <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{t.assignee.name}</span>
                            ) : (
                              <span style={{ color: 'var(--danger)' }}>未指派</span>
                            )}
                          </td>
                          <td><span className={`badge badge-${t.status.toLowerCase()}`}>{t.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                onClick={() => setSelectedTicket(t)}
                                className="btn"
                                style={{ padding: '3px 8px', fontSize: '12px' }}
                              >
                                處置
                              </button>
                              {user?.role === 'ADMIN' && (
                                <button
                                  onClick={() => handleDeleteTicket(t.id)}
                                  className="btn btn-secondary"
                                  style={{ padding: '3px 6px', fontSize: '11px', color: 'var(--danger)' }}
                                >
                                  刪除
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 右側：工單處置面板 */}
            {selectedTicket && (
              <div className="card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                  <h3 className="title-3" style={{ margin: 0, fontWeight: 700 }}>
                    工單 #{selectedTicket.id} 維修處置
                  </h3>
                  <button onClick={() => setSelectedTicket(null)} className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }}>
                    <IconX size={14} />
                    關閉
                  </button>
                </div>

                <div className="card-inner" style={{ fontSize: '13px', lineHeight: '1.8', marginBottom: '16px' }}>
                  <div><strong style={{ color: 'var(--text-secondary)' }}>問題標題：</strong>{selectedTicket.title}</div>
                  <div><strong style={{ color: 'var(--text-secondary)' }}>設備位置：</strong>{selectedTicket.location}</div>
                  <div><strong style={{ color: 'var(--text-secondary)' }}>提報人員：</strong>{selectedTicket.creator?.name} ({selectedTicket.creator?.email || '訪客'})</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                    <strong style={{ color: 'var(--text-secondary)' }}>當前狀態：</strong>
                    <span className={`badge badge-${selectedTicket.status.toLowerCase()}`}>{selectedTicket.status}</span>
                  </div>
                  <div><strong style={{ color: 'var(--text-secondary)' }}>建立時間：</strong><span className="font-mono">{formatDate(selectedTicket.createdAt)}</span></div>
                  <div style={{ marginTop: '8px' }}>
                    <strong style={{ color: 'var(--text-secondary)' }}>詳細描述：</strong>
                    <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-main)', background: 'var(--surface-base)', padding: '10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', marginTop: '4px' }}>
                      {selectedTicket.description}
                    </div>
                  </div>
                </div>

                {/* 指派維修人員 */}
                <div style={{ marginBottom: '16px' }}>
                  <label className="caption-3" style={{ display: 'block', color: 'var(--text-main)', marginBottom: '6px' }}>
                    指派維修工程師：
                  </label>
                  <select
                    value={selectedTicket.assigneeId || ''}
                    onChange={(e) => handleAssignTicket(selectedTicket.id, e.target.value)}
                    className="form-input"
                    style={{ fontSize: '13px', padding: '8px 10px' }}
                  >
                    <option value="">-- 請指派工程師 --</option>
                    {technicians.map((tech) => (
                      <option key={tech.id} value={tech.id}>
                        {tech.name} ({tech.email}) [在辦: {tech.workload?.activeTotal || 0} 件]
                      </option>
                    ))}
                  </select>
                </div>

                {/* 狀態切換按鈕組 (Skill B9 Physical Feedback Active States) */}
                <div style={{ marginBottom: '16px' }}>
                  <label className="caption-3" style={{ display: 'block', color: 'var(--text-main)', marginBottom: '6px' }}>
                    變更維修狀態 (即時同步至一般使用者查詢頁)：
                  </label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleUpdateTicketStatus(selectedTicket.id, 'OPEN')}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                    >
                      待維修 (OPEN)
                    </button>
                    <button
                      onClick={() => handleUpdateTicketStatus(selectedTicket.id, 'IN_PROGRESS')}
                      className="btn"
                      style={{ padding: '6px 10px', fontSize: '12px', backgroundColor: 'var(--warning)', borderColor: 'var(--warning)' }}
                    >
                      維修中 (IN_PROGRESS)
                    </button>
                    <button
                      onClick={() => handleUpdateTicketStatus(selectedTicket.id, 'RESOLVED')}
                      className="btn btn-success"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                    >
                      維修完 (RESOLVED)
                    </button>
                    <button
                      onClick={() => handleUpdateTicketStatus(selectedTicket.id, 'CLOSED')}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                    >
                      結案 (CLOSED)
                    </button>
                  </div>
                </div>

                <hr style={{ margin: '16px 0', borderColor: 'var(--border)' }} />

                {/* 維修處理紀錄與內部備忘 */}
                <h4 className="title-4" style={{ marginBottom: '10px', fontWeight: 600 }}>維修處理紀錄與技術備忘</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '160px', overflowY: 'auto', marginBottom: '12px' }}>
                  {selectedTicket.notes && selectedTicket.notes.length > 0 ? (
                    selectedTicket.notes.map((n) => (
                      <div
                        key={n.id}
                        className="card-inner"
                        style={{
                          borderLeft: n.isInternal ? '3px solid var(--warning)' : '3px solid var(--primary)',
                          padding: '8px 10px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '11px', marginBottom: '2px' }}>
                          <span style={{ fontWeight: 600 }}>
                            {n.author?.name} {n.isInternal && <strong style={{ color: 'var(--warning)' }}>[內部備忘]</strong>}
                          </span>
                          <span className="font-mono">{formatDate(n.createdAt)}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-main)' }}>{n.content}</div>
                      </div>
                    ))
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>暫無處理紀錄備忘。</p>
                  )}
                </div>

                <form onSubmit={handleAddTicketNote}>
                  <div className="input-group" style={{ marginBottom: '8px' }}>
                    <input
                      type="text"
                      placeholder="填寫處置紀錄或更換零件備忘..."
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      required
                      className="form-input"
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                      />
                      僅限後台可見內部筆記
                    </label>
                    <button type="submit" className="btn" style={{ fontSize: '12px', padding: '6px 14px' }}>
                      新增處置筆記
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* 模組 4: 維修紀錄管理 (Maintenance History) */}
        {/* =================================================================== */}
        {!loading && activeTab === 'history' && (
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ marginBottom: '20px' }}>
              <h3 className="title-1" style={{ margin: 0, fontWeight: 700 }}>
                歷史維修紀錄與完工清單 ({historyRecords.length} 筆)
              </h3>
              <p className="caption-4" style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>
                歷史工單全面稽核存查，可依設備歷次維修狀況、完工日期區間或關鍵字篩選
              </p>
            </div>

            {/* 篩選工具列 */}
            <div
              className="card-inner"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px',
                marginBottom: '20px',
              }}
            >
              <div>
                <label className="caption-4" style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>工單狀態</label>
                <select
                  value={historyFilter.status}
                  onChange={(e) => setHistoryFilter({ ...historyFilter, status: e.target.value })}
                  className="form-input"
                  style={{ fontSize: '13px', padding: '7px 10px' }}
                >
                  <option value="">全部狀態</option>
                  <option value="RESOLVED">已完成 (RESOLVED / CLOSED)</option>
                  <option value="IN_PROGRESS">處理中 (IN_PROGRESS)</option>
                  <option value="OPEN">待維修 (OPEN)</option>
                </select>
              </div>

              <div>
                <label className="caption-4" style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>起始日期</label>
                <input
                  type="date"
                  value={historyFilter.startDate}
                  onChange={(e) => setHistoryFilter({ ...historyFilter, startDate: e.target.value })}
                  className="form-input"
                  style={{ fontSize: '13px', padding: '7px 10px' }}
                />
              </div>

              <div>
                <label className="caption-4" style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>結束日期</label>
                <input
                  type="date"
                  value={historyFilter.endDate}
                  onChange={(e) => setHistoryFilter({ ...historyFilter, endDate: e.target.value })}
                  className="form-input"
                  style={{ fontSize: '13px', padding: '7px 10px' }}
                />
              </div>

              <div>
                <label className="caption-4" style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>關鍵字搜尋</label>
                <input
                  type="text"
                  placeholder="標題、設備或地點..."
                  value={historyFilter.search}
                  onChange={(e) => setHistoryFilter({ ...historyFilter, search: e.target.value })}
                  className="form-input"
                  style={{ fontSize: '13px', padding: '7px 10px' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  onClick={fetchHistory}
                  className="btn"
                  style={{ width: '100%', padding: '8px', fontSize: '13px' }}
                >
                  <IconSearch size={14} />
                  執行篩選
                </button>
              </div>
            </div>

            {historyRecords.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                無符合條件之歷史維修紀錄
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>工單號</th>
                      <th>設備編號與名稱</th>
                      <th>故障標題</th>
                      <th>報修地點</th>
                      <th>維修工程師</th>
                      <th>報修時間</th>
                      <th>完成時間</th>
                      <th>狀態</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRecords.map((h) => (
                      <tr key={h.id}>
                        <td><span className="font-mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>#{h.id}</span></td>
                        <td>
                          <strong>{h.asset?.name || '電腦設備'}</strong>
                          <div className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{h.asset?.assetTag || '無標籤'}</div>
                        </td>
                        <td style={{ fontSize: '13px' }}>{h.title}</td>
                        <td style={{ fontSize: '12px' }}>{h.location}</td>
                        <td style={{ fontSize: '12px' }}>{h.assignee?.name || '無指派'}</td>
                        <td className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(h.createdAt)}</td>
                        <td className="font-mono" style={{ fontSize: '12px', color: 'var(--success)' }}>
                          {h.status === 'RESOLVED' || h.status === 'CLOSED' ? formatDate(h.updatedAt) : '-'}
                        </td>
                        <td><span className={`badge badge-${h.status.toLowerCase()}`}>{h.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* 模組 3: 管理人員管理 (Admin & Staff Management - 限 ADMIN) */}
        {/* =================================================================== */}
        {!loading && activeTab === 'users' && user?.role === 'ADMIN' && (
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <h3 className="title-1" style={{ margin: 0, fontWeight: 700 }}>
                  管理人員與維修技師帳號 ({usersList.length} 人)
                </h3>
                <p className="caption-4" style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  建立後台維修技師、分配角色權限與維護帳號狀態
                </p>
              </div>
              <button onClick={openNewUserModal} className="btn" style={{ fontSize: '13px' }}>
                <IconPlus size={15} />
                新增管理人員帳號
              </button>
            </div>

            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>姓名</th>
                    <th>電子郵件 (帳號)</th>
                    <th>角色權限</th>
                    <th>所屬單位 / 系所</th>
                    <th>聯絡電話</th>
                    <th>建立時間</th>
                    <th>管理操作</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td><code className="font-mono">{u.email}</code></td>
                      <td>
                        <span className={`badge ${u.role === 'ADMIN' ? 'badge-admin' : u.role === 'AGENT' ? 'badge-agent' : 'badge-user'}`}>
                          {u.role === 'ADMIN' ? '系統管理員' : u.role === 'AGENT' ? '維修技師' : '一般使用者'}
                        </span>
                      </td>
                      <td style={{ fontSize: '13px' }}>{u.department || '-'}</td>
                      <td style={{ fontSize: '12px' }}>{u.phone || '-'}</td>
                      <td className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(u.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => openEditUserModal(u)}
                            className="btn btn-secondary"
                            style={{ padding: '3px 8px', fontSize: '12px' }}
                          >
                            編輯
                          </button>
                          {u.id !== user.id && (
                            <button
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="btn btn-secondary"
                              style={{ padding: '3px 8px', fontSize: '12px', color: 'var(--danger)' }}
                            >
                              刪除
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 彈窗 1: 新增 / 編輯設備機台 Modal */}
      {showAssetModal && (
        <div className="modal-overlay" onClick={() => setShowAssetModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
              <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                {editingAsset ? `編輯設備：${editingAsset.assetTag}` : '新增電腦設備機台'}
              </h3>
              <button onClick={() => setShowAssetModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <IconX size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveAsset}>
              <div className="input-group">
                <label>設備編號 / 財產標籤 (Asset Tag) *</label>
                <input
                  type="text"
                  required
                  placeholder="例如: PC-302-35"
                  value={assetForm.assetTag}
                  onChange={(e) => setAssetForm({ ...assetForm, assetTag: e.target.value })}
                  className="form-input font-mono"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="input-group">
                  <label>設備名稱 *</label>
                  <input
                    type="text"
                    required
                    placeholder="例如: 教學主機"
                    value={assetForm.name}
                    onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="input-group">
                  <label>運作狀態</label>
                  <select
                    value={assetForm.status}
                    onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value })}
                    className="form-input"
                  >
                    <option value="NORMAL">正常 (NORMAL)</option>
                    <option value="FAULTY">故障中 (FAULTY)</option>
                    <option value="MAINTENANCE">維護保養中 (MAINTENANCE)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="input-group">
                  <label>所在教室 / 地點 *</label>
                  <input
                    type="text"
                    required
                    placeholder="例如: 電資大樓 302"
                    value={assetForm.classroom}
                    onChange={(e) => setAssetForm({ ...assetForm, classroom: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="input-group">
                  <label>機位編號 *</label>
                  <input
                    type="text"
                    required
                    placeholder="例如: 35 號機"
                    value={assetForm.seatNumber}
                    onChange={(e) => setAssetForm({ ...assetForm, seatNumber: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="input-group">
                <label>IP 位址 (選填)</label>
                <input
                  type="text"
                  placeholder="例如: 192.168.30.35"
                  value={assetForm.ipAddress}
                  onChange={(e) => setAssetForm({ ...assetForm, ipAddress: e.target.value })}
                  className="form-input font-mono"
                />
              </div>

              <div className="input-group">
                <label>硬體規格資訊 (選填)</label>
                <input
                  type="text"
                  placeholder="例如: i7-13700 / 32G / RTX 4060"
                  value={assetForm.specInfo}
                  onChange={(e) => setAssetForm({ ...assetForm, specInfo: e.target.value })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="submit" className="btn" style={{ flex: 1, padding: '10px' }}>儲存設備資料</button>
                <button type="button" onClick={() => setShowAssetModal(false)} className="btn btn-secondary" style={{ padding: '10px 18px' }}>取消</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 彈窗 2: 設備 QR Code 預覽與下載列印 Modal */}
      {qrModalAsset && (
        <div className="modal-overlay" onClick={() => setQrModalAsset(null)}>
          <div className="modal-dialog" style={{ maxWidth: '440px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                設備報修 QR Code
              </h3>
              <button onClick={() => setQrModalAsset(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <IconX size={20} />
              </button>
            </div>

            <p className="caption-4" style={{ color: 'var(--text-muted)', margin: '0 0 16px' }}>
              掃描此 QR Code 將自動導向報修系統並帶入此機台資訊
            </p>

            <div
              style={{
                background: '#ffffff',
                padding: '16px',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border)',
                display: 'inline-block',
                margin: '0 auto 16px',
              }}
            >
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR Code" style={{ width: '220px', height: '220px', display: 'block' }} />
              ) : (
                <p>產生中...</p>
              )}
            </div>

            <div className="card-inner" style={{ fontSize: '13px', lineHeight: '1.8', textAlign: 'left', marginBottom: '20px' }}>
              <div><strong style={{ color: 'var(--text-secondary)' }}>設備編號：</strong><span className="font-mono">{qrModalAsset.assetTag}</span></div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>設備名稱：</strong>{qrModalAsset.name}</div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>所在教室：</strong>{qrModalAsset.classroom} ({qrModalAsset.seatNumber})</div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button onClick={handleDownloadQr} className="btn" style={{ fontSize: '13px' }}>
                <IconUpload size={15} style={{ transform: 'rotate(180deg)' }} />
                下載圖片
              </button>
              <button onClick={handlePrintQr} className="btn btn-success" style={{ fontSize: '13px' }}>
                列印標籤
              </button>
              <button onClick={() => setQrModalAsset(null)} className="btn btn-secondary" style={{ fontSize: '13px' }}>
                關閉
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 彈窗 3: 新增 / 編輯管理人員 Modal */}
      {showUserModal && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
              <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                {editingUser ? `編輯人員：${editingUser.name}` : '新增管理人員帳號'}
              </h3>
              <button onClick={() => setShowUserModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <IconX size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveUser}>
              <div className="input-group">
                <label>姓名 *</label>
                <input
                  type="text"
                  required
                  placeholder="例如: 李維修工程師"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="input-group">
                <label>電子郵件 (登入帳號) *</label>
                <input
                  type="email"
                  required
                  disabled={!!editingUser}
                  placeholder="例如: tech@school.edu.tw"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="form-input font-mono"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="input-group">
                  <label>角色權限 *</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    className="form-input"
                  >
                    <option value="AGENT">維修技師 (AGENT)</option>
                    <option value="ADMIN">系統管理員 (ADMIN)</option>
                    <option value="USER">一般使用者 (USER)</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>聯絡電話</label>
                  <input
                    type="tel"
                    placeholder="例如: 分機 1234"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="input-group">
                <label>所屬單位 / 處室</label>
                <input
                  type="text"
                  placeholder="例如: 計資中心網路組"
                  value={userForm.department}
                  onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="input-group">
                <label>{editingUser ? '重設密碼 (若不修改請留空)' : '登入密碼 *'}</label>
                <input
                  type="password"
                  required={!editingUser}
                  placeholder={editingUser ? '留空表示維持原密碼' : '請輸入密碼'}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="submit" className="btn" style={{ flex: 1, padding: '10px' }}>儲存人員資料</button>
                <button type="button" onClick={() => setShowUserModal(false)} className="btn btn-secondary" style={{ padding: '10px 18px' }}>取消</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
