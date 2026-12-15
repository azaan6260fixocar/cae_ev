import React, { useState } from 'react';
import { Login } from './components/Login';
import { RoleLayout } from './components/RoleLayout';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ManagerDashboard } from './components/manager/ManagerDashboard';
import { DealerDashboard } from './components/dealer/DealerDashboard';
import { AccountantDashboard } from './components/accountant/AccountantDashboard';
import { PackagerDashboard } from './components/packager/PackagerDashboard';
import { localDB, supabase } from './lib/supabase';
import { UserProfile } from './types';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    return localDB.getCurrentUser();
  });
  const [activeTab, setActiveTab] = useState<string>(() => {
    const u = localDB.getCurrentUser();
    if (u?.role === 'admin') return 'catalog';
    if (u?.role === 'manager') return 'orders';
    if (u?.role === 'dealer') return 'catalog';
    if (u?.role === 'accountant') return 'ledgers';
    if (u?.role === 'packager') return 'queue';
    return 'catalog';
  });

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    localStorage.removeItem('cae_current_user');
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={u => { setUser(u); setActiveTab(u.role === 'admin' ? 'catalog' : u.role === 'dealer' ? 'catalog' : u.role === 'accountant' ? 'ledgers' : u.role === 'packager' ? 'queue' : 'orders'); }} />;
  }

  const renderDashboard = () => {
    switch (user.role) {
      case 'admin':
        return <AdminDashboard currentUser={user} />;
      case 'manager':
        return <ManagerDashboard currentUser={user} />;
      case 'dealer':
        return <DealerDashboard currentUser={user} />;
      case 'accountant':
        return <AccountantDashboard currentUser={user} />;
      case 'packager':
        return <PackagerDashboard currentUser={user} />;
      default:
        return <DealerDashboard currentUser={user} />;
    }
  };

  return (
    <RoleLayout
      user={user}
      onLogout={handleLogout}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    >
      {renderDashboard()}
    </RoleLayout>
  );
}
