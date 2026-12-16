# 校園電腦設備故障報修與維修管理系統 (Campus IT Ticketing System)

基於 **React (Vite) + Node.js (Express) + MySQL (XAMPP / Docker) + Prisma ORM + JWT + RBAC** 架構之校園電腦設備故障報修、即時維修進度公開查詢與後台行政維護管理系統。

---

## 頁面導覽與系統架構

```text
系統首頁 (/)
├── 1. 故障報修 (/report) [一般使用者端，免登入]
│   ├── 📱 QR Code 掃碼報修 (相機即時掃描、上傳 QR 圖片、網址自動帶入)
│   └── ✍️ 一般報修 (手動輸入 / 既有設備選單)
│
├── 2. 查看電腦維修情況 (/repairs) [一般使用者端，公開唯讀，免登入]
│   ├── 🟡 維修中 (IN_PROGRESS)
│   ├── 🔵 待維修 (OPEN)
│   └── 🟢 維修完 (RESOLVED / CLOSED)
│   └── (限制僅顯示最近一個月內建立之工單，即時同步後台資料)
│
└── 3. 後台管理人員登入 (/admin/login) [獨立入口，限維修工程師與系統管理員]
    └── 後台管理系統 (/admin/dashboard)
        ├── 📊 系統儀表板 (大盤統計、妥善率、近期報修動態、熱點排行)
        ├── 🖥️ 設備管理 (新增/編輯/停用設備、產生/下載/列印 QR Code)
        ├── 📋 維修工單管理 (工單調度、指派技師、變更狀態、技術備忘)
        ├── 📜 維修紀錄管理 (歷史維修紀錄、依設備與日期稽核)
        └── 👥 管理人員管理 (維修技師與管理員帳號建立、角色權限維護)
```

---

## 目錄架構

```text
mysite/
├── docker-compose.yml              # MySQL 8.0 容器設定檔
├── README.md                       # 專案說明與啟動指引
├── server/                         # 後端 Express API
│   ├── prisma/
│   │   └── schema.prisma          # 資料庫 Schema (User, Ticket, Note, Asset)
│   ├── src/
│   │   ├── config/prisma.js       # Prisma 客戶端實例
│   │   ├── controllers/           # public, admin, auth, ticket 控制器
│   │   ├── middlewares/           # JWT 驗證與 RBAC 角色防護
│   │   ├── routes/                # public, admin, auth, ticket 路由
│   │   └── server.js              # Express 進入點 (Port: 5000)
│   ├── .env                       # 資料庫與 JWT 環境變數
│   └── package.json
└── client/                         # 前端 React + Vite
    ├── src/
    │   ├── api/axiosInstance.js   # 自動附帶 JWT Token 與 401 攔截
    │   ├── components/            # ProtectedRoute 守衛等
    │   ├── context/AuthContext.jsx # 登入認證狀態共享
    │   ├── pages/
    │   │   ├── Home.jsx           # 系統首頁 (三大獨立入口卡片)
    │   │   ├── ReportIssue.jsx    # 故障報修 (QR Code 與手動輸入)
    │   │   ├── PublicRepairs.jsx  # 查看電腦維修情況 (最近一個月唯讀)
    │   │   ├── AdminLogin.jsx     # 後台管理員獨立登入頁面
    │   │   └── AdminPanel.jsx     # 後台主控台 (設備/工單/紀錄/人員/儀表板)
    │   ├── App.jsx                # 路由分級配置
    │   └── index.css              # 響應式風格樣式表
    ├── .env                       # 前端 API URL (Port: 5173)
    └── package.json
```

---

## 快速啟動指引

### 步驟 1：啟動 MySQL 資料庫

你可以選擇下列任一種方式啟動 MySQL：

#### 方式 A：使用本機 XAMPP 內建的 MySQL
1. 打開 **XAMPP Control Panel**，啟動 **MySQL** 服務。
2. 開啟瀏覽器進入 `http://localhost/phpmyadmin`，建立名稱為 `campus_ticketing` 的資料庫。
3. `server/.env` 預設已配置好連線：
   ```env
   DATABASE_URL="mysql://root:@localhost:3306/campus_ticketing"
   ```

#### 方式 B：使用 Docker Compose
```bash
docker-compose up -d
```
連線網址為：`mysql://ticket_user:ticket_password@localhost:3306/campus_ticketing`

---

### 步驟 2：啟動後端伺服器 (Server)

```bash
cd server
npm install

# 自動建立資料表並生成 Prisma Client
npm run prisma:push
npm run prisma:generate

# 啟動後端開發伺服器 (運行於 http://localhost:5000)
npm run dev
```

---

### 步驟 3：啟動前端介面 (Client)

```bash
cd ../client
npm install

# 啟動前端開發伺服器 (運行於 http://localhost:5173)
npm run dev
```

---

## 後台管理人員測試帳號

| 角色 (Role) | 登入帳號 (Email) | 密碼 (Password) | 存取權限說明 |
| :--- | :--- | :--- | :--- |
| **系統管理員 (ADMIN)** | `admin@school.edu.tw` | `password123` | 全模組權限 (設備、工單、維修紀錄、人員權限、大盤) |
| **維修工程師 (AGENT)** | `agent@school.edu.tw` | `password123` | 設備管理、維修工單調度、內部維修筆記、歷史紀錄 |
| **一般使用者 (USER)** | 不需要登入即可報修與查詢維修進度 | - | 首頁公開報修 (QR Code/手動)、查詢近一個月維修進度 |
