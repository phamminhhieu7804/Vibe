import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Package, Store, LogOut, Shield, Settings as SettingsIcon } from 'lucide-react';
import { cn } from './lib/utils';
import Stores from './pages/Stores';
import Packages from './pages/Packages';
import Settings from './pages/Settings';
import Login from './pages/Login';

function Layout({ children, onLogout }) {
  const location = useLocation();
  
  const navItems = [
    { path: '/', label: 'Quản lý Tài Khoản', icon: Store },
    { path: '/packages', label: 'Quản lý Gói Cước', icon: Package },
    { path: '/settings', label: 'Cấu hình Hệ thống', icon: SettingsIcon },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">MyAdminStaff</h1>
            <p className="text-xs text-slate-400">Super Admin Portal</p>
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                location.pathname === item.path 
                  ? "bg-blue-600 text-white" 
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          ))}
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={onLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-red-400 hover:bg-red-400/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Đăng xuất
          </button>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-auto bg-gray-50 p-6">
          <div className="max-w-6xl mx-auto h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

import { UIProvider } from './contexts/UIContext';

function App() {
  // Simple auth state for Super Admin
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('superadmin_auth') === 'true';
  });

  const handleLogin = () => {
    localStorage.setItem('superadmin_auth', 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('superadmin_auth');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <UIProvider>
        <Login onLogin={handleLogin} />
      </UIProvider>
    );
  }

  return (
    <UIProvider>
      <BrowserRouter>
        <Layout onLogout={handleLogout}>
          <Routes>
            <Route path="/" element={<Stores />} />
            <Route path="/packages" element={<Packages />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </UIProvider>
  );
}

export default App;
