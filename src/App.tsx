import React, { Suspense, lazy, useCallback, useState } from 'react';
import { RoleLayout } from './components/RoleLayout';
import { localDB, supabase } from './lib/supabase';
import { UserProfile } from './types';

// Code-split each role dashboard & login so mobile devices only load the active role
const Login = lazy(() =>
  import('./components/Login').then(m => ({ default: m.Login }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard }))
);
const ManagerDashboard = lazy(() =>
  import('./components/manager/ManagerDashboard').then(m => ({ default: m.ManagerDashboard }))
);
const DealerDashboard = lazy(() =>
  import('./components/dealer/DealerDashboard').then(m => ({ default: m.DealerDashboard }))
);
const AccountantDashboard = lazy(() =>
  import('./components/accountant/AccountantDashboard').then(m => ({
    default: m.AccountantDashboard,
  }))
);
const PackagerDashboard = lazy(() =>
  import('./components/packager/PackagerDashboard').then(m => ({ default: m.PackagerDashboard }))
);

function getDefaultTabForRole(role?: UserProfile['role']): string {
  switch (role) {
    case 'admin':
      return 'catalog';
    case 'manager':
      return 'orders';
    case 'dealer':
      return 'catalog';
    case 'accountant':
      return 'ledgers';
    case 'packager':
      return 'queue';
    default:
      return 'catalog';
  }
}

const DashboardLoader: React.FC = () => (
  <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 text-slate-500">
    <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
    <p className="text-xs font-medium">Loading workspace...</p>
  </div>
);

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => localDB.getCurrentUser());
  const [activeTab, setActiveTab] = useState<string>(() =>
    getDefaultTabForRole(localDB.getCurrentUser()?.role)
  );

  const handleLogin = useCallback((u: UserProfile) => {
    localDB.setCurrentUser(u);
    setUser(u);
    setActiveTab(getDefaultTabForRole(u.role));
  }, []);

  const handleSwitchUser = useCallback((u: UserProfile) => {
    localDB.setCurrentUser(u);
    setUser(u);
    setActiveTab(getDefaultTabForRole(u.role));
  }, []);

  const handleLogout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    localDB.clearCurrentUser();
    setUser(null);
  }, []);

  if (!user) {
    return (
      <Suspense fallback={<DashboardLoader />}>
        <Login onLogin={handleLogin} />
      </Suspense>
    );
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
      onSwitchUser={handleSwitchUser}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    >
      <Suspense fallback={<DashboardLoader />}>{renderDashboard()}</Suspense>
    </RoleLayout>
  );
}
