import axios from 'axios';

// 建立 Axios 實例
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * 請求攔截器 (Request Interceptor)
 * 發送請求前自動從 sessionStorage 提取 JWT Token 放進所有 API 請求（含公開端）的 Header
 */
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * 回應攔截器 (Response Interceptor)
 * 統一處理業務資料解構與 401 (未授權/Token過期) 清除 sessionStorage 與導向
 */
api.interceptors.response.use(
  (response) => {
    // 直接返回後端回應的資料層級
    return response.data;
  },
  (error) => {
    if (error.response) {
      const { status } = error.response;
      const requestUrl = error.config?.url || '';

      // 401 憑證失效（排除登入端點本身的帳密錯誤）：清除 sessionStorage 並同步前端狀態
      if (status === 401 && !requestUrl.includes('/auth/login')) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.dispatchEvent(new Event('auth:unauthorized'));

        const currentPathname = window.location.pathname;
        const publicPaths = ['/', '/report', '/repair', '/repairs', '/status', '/admin/login', '/login'];
        if (!publicPaths.includes(currentPathname)) {
          const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
          window.location.href = `/admin/login?redirect=${currentPath}`;
        }
      } else if (status === 403) {
        console.warn('[RBAC] 存取被拒：當前帳號無此操作權限');
      }
    } else {
      console.error('[Network Error] 無法連線至伺服器，請檢查網路或後端狀態');
    }

    return Promise.reject(error);
  }
);

export default api;
