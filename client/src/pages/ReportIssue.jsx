import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import {
  IconQrCode,
  IconCamera,
  IconUpload,
  IconCheckCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconSearch,
  IconFileText,
  IconLaptop,
  IconX,
  IconUser,
  IconPlus
} from '../components/Icons';

export default function ReportIssue() {
  const [searchParams] = useSearchParams();
  const initialTag = searchParams.get('tag') || '';

  // 報修方式選擇：'qrcode' (QR Code 掃碼報修) | 'manual' (一般手動報修)
  const [reportMethod, setReportMethod] = useState(initialTag ? 'qrcode' : 'qrcode');

  // 設備資產快顯資料 (QR Code 掃到或手動選到後帶入)
  const [assetInfo, setAssetInfo] = useState(null);
  const [loadingAsset, setLoadingAsset] = useState(false);
  const [assetError, setAssetError] = useState('');

  // 所有設備清單 (供手動報修下拉選單使用)
  const [availableAssets, setAvailableAssets] = useState([]);

  // 表單資料
  const [formData, setFormData] = useState({
    assetTag: initialTag,
    assetName: '',
    location: '',
    title: '',
    description: '',
    priority: 'MEDIUM',
    reporterName: '',
    reporterPhone: '',
    reporterEmail: '',
    photoUrl: '',
  });

  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);

  // 相機掃描狀態
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const scannerRef = useRef(null);

  // 載入全校公開設備清單 (手動輸入選單使用)
  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const res = await api.get('/public/assets');
        setAvailableAssets(res.assets || []);
      } catch (err) {
        console.error('載入設備清單失敗:', err);
      }
    };
    fetchAssets();
  }, []);

  // 若 URL 帶有 ?tag=xxx，自動發動設備識別
  useEffect(() => {
    if (initialTag) {
      lookupAssetByTag(initialTag);
    }
  }, [initialTag]);

  // 依據設備標籤向後端查詢設備詳情
  const lookupAssetByTag = async (tag) => {
    if (!tag || !tag.trim()) return;
    setLoadingAsset(true);
    setAssetError('');
    try {
      const cleanTag = tag.trim().replace(/^.*[?&]tag=/, '');
      const res = await api.get(`/public/assets/tag/${cleanTag}`);
      const asset = res.asset;
      setAssetInfo(asset);
      setFormData((prev) => ({
        ...prev,
        assetTag: asset.assetTag,
        assetName: asset.name,
        location: `${asset.classroom} ${asset.seatNumber}`,
        title: prev.title || `[${asset.assetTag}] ${asset.name} 故障異常`,
      }));
    } catch (err) {
      setAssetError(err.response?.data?.message || `找不到設備編號 [${tag}] 的資料，您仍可手動填寫地點進行報修。`);
      setAssetInfo(null);
    } finally {
      setLoadingAsset(false);
    }
  };

  // 啟動相機掃描器
  const startCameraScanner = () => {
    setIsScannerOpen(true);
    setTimeout(() => {
      try {
        const html5QrcodeScanner = new Html5QrcodeScanner(
          'qr-reader',
          { fps: 10, qrbox: { width: 250, height: 250 } },
          false
        );

        html5QrcodeScanner.render(
          (decodedText) => {
            let tag = decodedText;
            try {
              if (decodedText.includes('tag=')) {
                const url = new URL(decodedText);
                tag = url.searchParams.get('tag') || decodedText;
              }
            } catch (e) {}
            html5QrcodeScanner.clear();
            setIsScannerOpen(false);
            lookupAssetByTag(tag);
          },
          () => {}
        );
        scannerRef.current = html5QrcodeScanner;
      } catch (err) {
        console.error('啟動相機掃描器失敗:', err);
        alert('無法啟動相機掃描，請確認瀏覽器相機權限，或直接輸入設備編號。');
        setIsScannerOpen(false);
      }
    }, 100);
  };

  // 關閉掃描器
  const closeCameraScanner = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
      } catch (e) {}
    }
    setIsScannerOpen(false);
  };

  // 圖片掃描檔案上傳處理
  const handleFileScan = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const html5QrCode = new Html5Qrcode('qr-reader-file');
      const decodedText = await html5QrCode.scanFile(file, true);
      let tag = decodedText;
      if (decodedText.includes('tag=')) {
        try {
          const url = new URL(decodedText);
          tag = url.searchParams.get('tag') || decodedText;
        } catch (err) {}
      }
      lookupAssetByTag(tag);
      html5QrCode.clear();
    } catch (err) {
      alert('無法自此圖片中識別出有效的設備 QR Code，請確認圖片清晰度或嘗試相機掃描。');
    }
  };

  // 處理手動選擇既有設備
  const handleSelectAsset = (e) => {
    const assetId = e.target.value;
    if (!assetId) {
      setAssetInfo(null);
      return;
    }
    const found = availableAssets.find((a) => a.id === parseInt(assetId, 10));
    if (found) {
      setAssetInfo(found);
      setFormData((prev) => ({
        ...prev,
        assetTag: found.assetTag,
        assetName: found.name,
        location: `${found.classroom} ${found.seatNumber}`,
        title: prev.title || `[${found.assetTag}] ${found.name} 故障異常`,
      }));
    }
  };

  // 處理故障照片上傳
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('照片檔案過大，請選擇小於 3MB 之圖檔');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64 = uploadEvent.target.result;
      setPhotoPreview(base64);
      setFormData((prev) => ({ ...prev, photoUrl: base64 }));
    };
    reader.readAsDataURL(file);
  };

  // 提交報修工單
  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.description.trim()) {
      setErrorMessage('請填寫故障詳細描述');
      return;
    }
    if (!formData.location.trim() && !formData.assetTag.trim()) {
      setErrorMessage('請填寫故障設備之地點或編號');
      return;
    }
    if (!formData.reporterName.trim() || !formData.reporterPhone.trim()) {
      setErrorMessage('請填寫報修人姓名與聯絡電話，以便維修人員聯繫確認');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: formData.title.trim() || (assetInfo ? `[${assetInfo.assetTag}] ${assetInfo.name} 故障` : '電腦設備故障報修'),
        description: formData.description.trim(),
        location: formData.location.trim(),
        priority: formData.priority,
        assetId: assetInfo?.id || null,
        assetTag: formData.assetTag.trim() || null,
        reporterName: formData.reporterName.trim(),
        reporterPhone: formData.reporterPhone.trim(),
        reporterEmail: formData.reporterEmail.trim() || null,
        photoUrl: formData.photoUrl || null,
      };

      const res = await api.post('/public/tickets', payload);
      setSubmittedTicket(res.ticket);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || '提報工單失敗，請稍候重試');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSubmittedTicket(null);
    setAssetInfo(null);
    setPhotoPreview('');
    setFormData({
      assetTag: '',
      assetName: '',
      location: '',
      title: '',
      description: '',
      priority: 'MEDIUM',
      reporterName: '',
      reporterPhone: '',
      reporterEmail: '',
      photoUrl: '',
    });
  };

  return (
    <div className="page-shell report-page" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-color)', display: 'flex', flexDirection: 'column' }}>
      {/* 頂部導覽列 */}
      <header
        style={{
          background: 'var(--surface-base)',
          borderBottom: '1px solid var(--border)',
          padding: '16px 24px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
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
                backgroundColor: 'var(--primary-surface)',
                border: '1px solid var(--primary-border)',
                color: 'var(--primary)',
                textDecoration: 'none',
              }}
            >
              <IconLaptop size={20} />
            </Link>
            <div>
              <h1 className="title-2" style={{ margin: 0, color: 'var(--text-main)', fontWeight: 700 }}>
                電腦設備故障報修
              </h1>
              <p className="caption-5" style={{ margin: 0, color: 'var(--text-muted)' }}>
                Equipment Fault Reporting
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/repairs" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>
              <IconSearch size={15} />
              維修情況
            </Link>
            <Link to="/" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>
              <IconArrowLeft size={15} />
              返回首頁
            </Link>
          </div>
        </div>
      </header>

      {/* 主體內容 */}
      <main style={{ flex: 1, maxWidth: '840px', width: '100%', margin: '0 auto', padding: '32px 16px 64px' }}>
        {/* 提報成功畫面 */}
        {submittedTicket ? (
          <div className="card" style={{ padding: '40px 32px', textAlign: 'center' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--success-surface)',
                border: '1px solid var(--success-border)',
                color: 'var(--success)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <IconCheckCircle size={32} />
            </div>

            <h2 className="heading-5" style={{ color: 'var(--text-main)', marginBottom: '8px' }}>
              報修工單提報成功
            </h2>
            <p className="body-5" style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
              系統已成功登記此筆維修案件，維修工程師將排程檢測處理。
            </p>

            <div
              className="card-inner"
              style={{
                textAlign: 'left',
                maxWidth: '560px',
                margin: '0 auto 28px',
                lineHeight: '1.9',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '8px', marginBottom: '8px' }}>
                <span className="caption-2" style={{ color: 'var(--text-muted)' }}>工單編號</span>
                <span className="title-2 font-mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>#{submittedTicket.id}</span>
              </div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>報修標題：</strong>{submittedTicket.title}</div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>設備位置：</strong>{submittedTicket.location}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: 'var(--text-secondary)' }}>當前狀態：</strong>
                <span className="badge badge-open">待維修 (OPEN)</span>
              </div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>優先級別：</strong>{submittedTicket.priority}</div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>提報時間：</strong><span className="font-mono">{new Date(submittedTicket.createdAt).toLocaleString('zh-TW')}</span></div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/repairs" className="btn btn-success" style={{ padding: '10px 20px', fontSize: '14px' }}>
                <IconSearch size={16} />
                查看全校維修進度
              </Link>
              <button onClick={handleResetForm} className="btn btn-secondary" style={{ padding: '10px 20px', fontSize: '14px' }}>
                <IconPlus size={16} />
                繼續填報另一筆
              </button>
              <Link to="/" className="btn btn-secondary" style={{ padding: '10px 20px', fontSize: '14px' }}>
                返回首頁
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {/* 報修途徑切換 (Segmented Buttons) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginBottom: '24px',
              }}
            >
              <button
                type="button"
                onClick={() => setReportMethod('qrcode')}
                className="btn"
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: reportMethod === 'qrcode' ? 'var(--primary-surface)' : 'var(--surface-base)',
                  borderColor: reportMethod === 'qrcode' ? 'var(--primary)' : 'var(--border)',
                  color: reportMethod === 'qrcode' ? 'var(--primary)' : 'var(--text-secondary)',
                  borderWidth: '1px',
                  fontWeight: 600,
                  fontSize: '15px',
                }}
              >
                <IconQrCode size={19} color={reportMethod === 'qrcode' ? 'var(--primary)' : 'var(--text-muted)'} />
                途徑一：QR Code 掃碼報修
              </button>

              <button
                type="button"
                onClick={() => setReportMethod('manual')}
                className="btn"
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: reportMethod === 'manual' ? 'var(--primary-surface)' : 'var(--surface-base)',
                  borderColor: reportMethod === 'manual' ? 'var(--primary)' : 'var(--border)',
                  color: reportMethod === 'manual' ? 'var(--primary)' : 'var(--text-secondary)',
                  borderWidth: '1px',
                  fontWeight: 600,
                  fontSize: '15px',
                }}
              >
                <IconFileText size={19} color={reportMethod === 'manual' ? 'var(--primary)' : 'var(--text-muted)'} />
                途徑二：一般報修（手動填報）
              </button>
            </div>

            {/* 錯誤訊息提示條 (Skill B9 inline specific error) */}
            {errorMessage && (
              <div
                style={{
                  backgroundColor: 'var(--danger-surface)',
                  color: 'var(--danger)',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-lg)',
                  marginBottom: '20px',
                  fontSize: '14px',
                  border: '1px solid var(--danger-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <IconAlertTriangle size={18} color="var(--danger)" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* 途徑一：QR Code 掃碼區塊 */}
            {reportMethod === 'qrcode' && (
              <div className="card" style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <IconQrCode size={20} color="var(--primary)" />
                  <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                    掃描機台上的 QR Code 標籤
                  </h3>
                </div>
                <p className="body-5" style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
                  對準貼於電腦主機或螢幕上的財產條碼標籤，系統將自動提取設備編號、機位與地點，免手動輸入。
                </p>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <button
                    type="button"
                    onClick={startCameraScanner}
                    className="btn"
                    style={{ fontSize: '14px', padding: '8px 16px' }}
                  >
                    <IconCamera size={17} />
                    開啟相機掃描
                  </button>

                  <label
                    className="btn btn-secondary"
                    style={{ fontSize: '14px', padding: '8px 16px', cursor: 'pointer' }}
                  >
                    <IconUpload size={17} />
                    上傳 QR Code 圖片
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileScan}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                {/* 隱藏的檔案 QR 解析容器 */}
                <div id="qr-reader-file" style={{ display: 'none' }}></div>

                {/* 攝影機掃描器彈出容器 */}
                {isScannerOpen && (
                  <div
                    style={{
                      border: '1px solid var(--primary-border)',
                      borderRadius: 'var(--radius-xl)',
                      padding: '16px',
                      marginBottom: '16px',
                      background: 'var(--primary-surface)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <span className="title-4" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        請將設備 QR Code 對準鏡頭區域
                      </span>
                      <button
                        type="button"
                        onClick={closeCameraScanner}
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                      >
                        <IconX size={14} />
                        關閉相機
                      </button>
                    </div>
                    <div id="qr-reader" style={{ width: '100%', maxWidth: '350px', margin: '0 auto', background: '#fff', borderRadius: 'var(--radius-lg)' }}></div>
                  </div>
                )}

                {/* 快捷手動輸入標籤查詢 */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="或直接輸入設備標籤 (例如: PC-302-15)"
                    value={formData.assetTag}
                    onChange={(e) => setFormData({ ...formData, assetTag: e.target.value })}
                    className="form-input"
                    style={{ flex: 1, fontFamily: 'var(--font-mono)' }}
                  />
                  <button
                    type="button"
                    onClick={() => lookupAssetByTag(formData.assetTag)}
                    className="btn btn-secondary"
                    disabled={loadingAsset}
                    style={{ padding: '9px 16px', fontSize: '14px' }}
                  >
                    {loadingAsset ? '查詢中...' : '識別設備'}
                  </button>
                </div>

                {assetError && (
                  <div style={{ color: 'var(--danger)', fontSize: '13px', marginTop: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconAlertTriangle size={15} />
                    <span>{assetError}</span>
                  </div>
                )}

                {/* 識別設備成功結果卡片 (Skill B3 Nested Radius Formula) */}
                {assetInfo && (
                  <div
                    className="card-inner"
                    style={{
                      marginTop: '16px',
                      backgroundColor: 'var(--success-surface)',
                      borderColor: 'var(--success-border)',
                      lineHeight: '1.7',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--success)', fontWeight: 700 }}>
                        <IconCheckCircle size={18} />
                        <span>已成功識別設備資訊</span>
                      </div>
                      <span className={`badge badge-${assetInfo.status?.toLowerCase() || 'normal'}`}>
                        {assetInfo.status === 'NORMAL' ? '正常' : assetInfo.status === 'FAULTY' ? '故障中' : '維護中'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                      <div><strong>設備編號：</strong><span className="font-mono">{assetInfo.assetTag}</span></div>
                      <div><strong>設備名稱：</strong>{assetInfo.name}</div>
                      <div><strong>所在教室：</strong>{assetInfo.classroom}</div>
                      <div><strong>機位編號：</strong>{assetInfo.seatNumber}</div>
                      {assetInfo.specInfo && <div><strong>硬體規格：</strong>{assetInfo.specInfo}</div>}
                      {assetInfo.ipAddress && <div><strong>IP 位址：</strong><span className="font-mono">{assetInfo.ipAddress}</span></div>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 途徑二：手動選取或輸入區塊 */}
            {reportMethod === 'manual' && (
              <div className="card" style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <IconFileText size={20} color="var(--primary)" />
                  <h3 className="title-2" style={{ margin: 0, fontWeight: 700 }}>
                    選取或自行輸入設備資訊
                  </h3>
                </div>
                <p className="body-5" style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
                  您可以直接從系統既有設備庫中快速挑選，或自行填寫教室與位置。
                </p>

                <div className="input-group">
                  <label>快速挑選已列管電腦 (選填)</label>
                  <select onChange={handleSelectAsset} className="form-input">
                    <option value="">-- 手動自行填寫，或從下方選取機台 --</option>
                    {availableAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        [{a.assetTag}] {a.classroom} {a.seatNumber} - {a.name} ({a.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="input-group">
                    <label>設備編號 / 財產標籤</label>
                    <input
                      type="text"
                      placeholder="例如: PC-302-15"
                      value={formData.assetTag}
                      onChange={(e) => setFormData({ ...formData, assetTag: e.target.value })}
                      className="form-input font-mono"
                    />
                  </div>
                  <div className="input-group">
                    <label>設備名稱</label>
                    <input
                      type="text"
                      placeholder="例如: 教學主機、印表機、投影機"
                      value={formData.assetName}
                      onChange={(e) => setFormData({ ...formData, assetName: e.target.value })}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label>設備所在位置 (教室 / 棟別 / 機位) *</label>
                  <input
                    type="text"
                    required
                    placeholder="例如: 電資大樓 302 電腦教室 15 號機、圖資大樓 1F"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>
            )}

            {/* 共同填寫表單：故障詳情與聯絡人 */}
            <form onSubmit={handleSubmitTicket} className="card">
              <h3 className="title-2" style={{ marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '10px', fontWeight: 700 }}>
                故障詳情與報修聯絡資訊
              </h3>

              {/* 報修標題與優先級 */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px' }}>
                <div className="input-group">
                  <label>報修問題簡述 (標題) *</label>
                  <input
                    type="text"
                    required
                    placeholder="例如: 開機無畫面、藍底白字、鍵盤無反應"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="input-group">
                  <label>緊急程度</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="form-input"
                  >
                    <option value="LOW">低 (不影響上課)</option>
                    <option value="MEDIUM">中 (一般維修排程)</option>
                    <option value="HIGH">高 (影響進行中課程)</option>
                    <option value="URGENT">緊急 (機房/重要伺服器)</option>
                  </select>
                </div>
              </div>

              {/* 故障詳細描述 */}
              <div className="input-group">
                <label>故障狀況詳細描述 *</label>
                <textarea
                  rows="4"
                  required
                  placeholder="請詳述設備發生故障時的狀況，例如：開機時有持續蜂鳴聲、特定軟體當機、螢幕出現彩色條紋等..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-input"
                ></textarea>
              </div>

              {/* 照片上傳 */}
              <div className="input-group">
                <label>上傳故障照片 (選填，有助於工程師預先備品)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="form-input"
                  style={{ fontSize: '13px' }}
                />
                {photoPreview && (
                  <div style={{ marginTop: '12px' }}>
                    <div className="caption-4" style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>照片預覽：</div>
                    <img
                      src={photoPreview}
                      alt="故障照片預覽"
                      style={{ maxHeight: '180px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}
                    />
                  </div>
                )}
              </div>

              {/* 報修人聯絡資訊 */}
              <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <IconUser size={18} color="var(--primary)" />
                  <h4 className="title-3" style={{ margin: 0, fontWeight: 600 }}>
                    報修人聯絡資料（進度通知與現場聯繫）
                  </h4>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  <div className="input-group">
                    <label>報修人姓名 *</label>
                    <input
                      type="text"
                      required
                      placeholder="例如: 王小明、林助教"
                      value={formData.reporterName}
                      onChange={(e) => setFormData({ ...formData, reporterName: e.target.value })}
                      className="form-input"
                    />
                  </div>

                  <div className="input-group">
                    <label>聯絡電話 / 手機 *</label>
                    <input
                      type="tel"
                      required
                      placeholder="例如: 0912-345-678 或 分機 1234"
                      value={formData.reporterPhone}
                      onChange={(e) => setFormData({ ...formData, reporterPhone: e.target.value })}
                      className="form-input"
                    />
                  </div>

                  <div className="input-group">
                    <label>電子信箱 (選填)</label>
                    <input
                      type="email"
                      placeholder="例如: student@school.edu.tw"
                      value={formData.reporterEmail}
                      onChange={(e) => setFormData({ ...formData, reporterEmail: e.target.value })}
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    padding: '12px 20px',
                    fontSize: '15px',
                    fontWeight: 600,
                  }}
                >
                  {submitting ? '正在傳送工單...' : '確認並提交報修申請'}
                </button>
                <Link
                  to="/"
                  className="btn btn-secondary"
                  style={{ padding: '12px 20px', fontSize: '15px' }}
                >
                  取消返回
                </Link>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
