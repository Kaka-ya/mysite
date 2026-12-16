import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * 通用 RBAC 路由守衛組件
 * @param {Array<string>} allowedRoles - 允許存取的角色陣列，例如 ['USER', 'AGENT', 'ADMIN']。若為空陣列則代表「僅需登入」。
 * @param {React.ReactNode} children - 選填，若無傳入則渲染 React Router 的 <Outlet />
 */
export const ProtectedRoute = ({ allowedRoles = [], children }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  // 若 AuthContext 仍在加載本機 Token，暫不轉址
  if (loading) {
    return null;
  }

  // 1. 檢查是否登入：未登入則重導向至 /admin/login，並記錄來訪路徑
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // 2. 檢查角色權限：若指定了允許角色，比對當前使用者角色 (大小寫相容)
  if (allowedRoles.length > 0) {
    const currentRole = user?.role?.toUpperCase();
    const isAuthorized = allowedRoles.map((r) => r.toUpperCase()).includes(currentRole);

    if (!isAuthorized) {
      // 權限不足重導向至 403 提示頁
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // 3. 驗證通過：若有傳入 children 則渲染 children，否則渲染巢狀 Outlet
  return children ? children : <Outlet />;
};

/**
 * 專屬管理員路由守衛 (語意化封裝)
 * 確保只有 ADMIN 角色能進入特定後台頁面
 */
export const AdminRoute = ({ children }) => {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      {children}
    </ProtectedRoute>
  );
};

export default ProtectedRoute;
