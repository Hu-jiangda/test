
import React from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';

// 页面
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { ScanPage } from './pages/ScanPage';
import { Inventory } from './pages/Inventory';
import { GoodsList } from './pages/GoodsList'; // New
import { Settings } from './pages/Settings';
import { Help } from './pages/Help';

// 受保护路由包装器
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

// 布局包装器
const AppLayout: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const hideNavbarPaths = ['/login', '/help']; 
  const showNavbar = user && !hideNavbarPaths.includes(location.pathname);

  return (
    <div className="h-full flex flex-col bg-slate-50 text-slate-900 font-sans antialiased">
      
      <div className={`flex-1 overflow-y-auto overflow-x-hidden scroll-smooth ${showNavbar ? 'pb-20' : ''}`}>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/scan" element={
            <ProtectedRoute>
              <ScanPage />
            </ProtectedRoute>
          } />
          
          <Route path="/inventory" element={
            <ProtectedRoute>
              <Inventory />
            </ProtectedRoute>
          } />
          
          {/* New Route for Goods List */}
          <Route path="/goods" element={
            <ProtectedRoute>
              <GoodsList />
            </ProtectedRoute>
          } />
          
          <Route path="/settings" element={
            <ProtectedRoute>
               <Settings />
            </ProtectedRoute>
          } />

          <Route path="/help" element={
            <ProtectedRoute>
               <Help />
            </ProtectedRoute>
          } />
        </Routes>
      </div>
      
      {showNavbar && <Navbar />}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AuthProvider>
        <HashRouter>
          <AppLayout />
        </HashRouter>
      </AuthProvider>
    </LanguageProvider>
  );
};

export default App;