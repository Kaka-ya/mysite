import React, { createContext, useContext, useState, useEffect } from 'react';

// 建立 AuthContext
const AuthContext = createContext(null);

/**
 * 認證狀態 Provider
 * 全局共享當前使用者的資訊、登入狀態與角色 (Role)
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  // loading 用於初始化檢查，防止登入狀態還未讀取完畢前路由誤判跳轉
  const [loading, setLoading] = useState(true);

  // 初始化：從 sessionStorage 還原使用者與憑證（僅限當前瀏覽器分頁有效）
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedToken = sessionStorage.getItem('token');
        const storedUser = sessionStorage.getItem('user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.error('還原使用者狀態失敗:', err);
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // 監聽 Axios 401 攔截器派發的失效事件，即時同步重設 React 認證狀態
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  /**
   * 登入成功更新狀態與儲存至 sessionStorage（切換公開端/後台保持登入，關閉分頁自動登出）
   * @param {Object} userData - 使用者資訊物件 (包含 id, name, role 等)
   * @param {string} authToken - JWT Token
   */
  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    sessionStorage.setItem('token', authToken);
    sessionStorage.setItem('user', JSON.stringify(userData));
  };

  /**
   * 登出並明確清理 sessionStorage 與前端認證狀態
   */
  const logout = () => {
    setUser(null);
    setToken(null);
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  };

  /**
   * 角色權限判斷輔助函式
   * @param {string|string[]} roles - 允許的角色名稱，如 'ADMIN' 或 ['AGENT', 'ADMIN']
   */
  const hasRole = (roles) => {
    if (!user || !user.role) return false;
    const roleList = Array.isArray(roles) ? roles : [roles];
    return roleList.map((r) => r.toUpperCase()).includes(user.role.toUpperCase());
  };

  const isAuthenticated = !!token && !!user;
  const isAdmin = isAuthenticated && hasRole(['ADMIN', 'AGENT']);

  const value = {
    user,
    token,
    isAuthenticated,
    isAdmin,
    role: user?.role || null,
    loading,
    login,
    logout,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading ? (
        children
      ) : (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#64748b' }}>
          正在驗證登入身分...
        </div>
      )}
    </AuthContext.Provider>
  );
};

/**
 * 自定義 Hook：便捷取得認證狀態與方法
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth 必須在 AuthProvider 內部使用');
  }
  return context;
};

export default AuthContext;

