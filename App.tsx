import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { MaintenanceView } from './components/MaintenanceView';
import { FinanceView } from './components/FinanceView';
import { PropertiesView } from './components/PropertiesView';
import { AmenitiesView } from './components/AmenitiesView';
import { AIChat } from './components/AIChat';
import { LoginView } from './components/LoginView';
import { ChangePasswordView } from './components/ChangePasswordView';
import { PackageReceptionView } from './components/PackageReceptionView';
import { UserManagementView } from './components/UserManagementView';
import { ResidentDashboard } from './components/dashboards/ResidentDashboard';
import { NAV_ITEMS, ROLE_PERMISSIONS } from './constants';
import { User } from './types';
import { logout, subscribeToAuthChanges } from './services/firebase';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // Subscribe to Firebase Auth State Changes
  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((user) => {
      setCurrentUser(user);
      setIsLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    await logout();
    setCurrentUser(null);
  };

  // Dashboard Router Logic
  const renderView = () => {
    // 1. RESIDENT VIEW (Restricted)
    if (currentUser?.role === 'RESIDENT' || currentUser?.role === 'Inquilino' || currentUser?.role === 'Propietario') {
      return <ResidentDashboard user={currentUser} />;
    }

    // 2. ADMIN VIEWS
    switch (currentView) {
      case 'dashboard': return <Dashboard />; // Or SuperAdminDashboard
      case 'users': return <UserManagementView />;
      case 'properties': return <PropertiesView />; // Digital Twin
      case 'maintenance': return <MaintenanceView />;
      case 'finance': return <FinanceView />;
      case 'amenities': return <AmenitiesView />;
      case 'packages': return <PackageReceptionView />;
      default: return (
        <div className="flex items-center justify-center h-full text-slate-400">
          Módulo en desarrollo (Microservicio: {currentView})
        </div>
      );
    }
  };

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm animate-pulse">Cargando sesión...</p>
        </div>
      </div>
    );
  }

  // If not logged in, show Login View
  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  // FORCE PASSWORD RESET CHECK
  if (currentUser.forcePasswordReset) {
    return <ChangePasswordView />;
  }

  // Authenticated Layout
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-xl z-10">
        <div className="p-6 border-b border-slate-800 flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold">M</div>
          <span className="font-bold text-lg tracking-wide">MacarenaPropTech<span className="text-blue-400 text-xs ml-1">AI</span></span>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {NAV_ITEMS.filter(item => {
            if (!currentUser) return false;
            const allowed = ROLE_PERMISSIONS[currentUser.role] || [];
            return allowed.includes(item.id);
          }).map(item => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentView === item.id
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <img src={currentUser.avatar} alt="User" className="w-10 h-10 rounded-full border-2 border-slate-700 bg-slate-800" />
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{currentUser.name}</p>
              <p className="text-xs text-slate-400 truncate">{currentUser.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-red-900/50 text-slate-300 hover:text-red-200 py-2 rounded-lg text-xs transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-800 dark:text-white capitalize">
            {NAV_ITEMS.find(n => n.id === currentView)?.label}
          </h1>
          <div className="flex items-center gap-4">
            <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-bold">Sistema Operativo</span>
            <button className="text-slate-400 hover:text-slate-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </button>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-auto p-8 relative">
          {renderView()}
        </div>
      </main>

      {/* AI Chat Agent Overlay */}
      <AIChat />

    </div>
  );
};

export default App;