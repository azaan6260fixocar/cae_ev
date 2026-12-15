import React, { useMemo, useState } from 'react';
import { UserProfile } from '../types';
import { localDB } from '../lib/supabase';
import { Shield, Zap, Wrench, DollarSign, Package, Users, LogOut, Building2, ChevronDown, CheckCircle2, ShoppingCart, FileText, BarChart3, Settings } from 'lucide-react';

interface RoleLayoutProps {
  user: UserProfile;
  onLogout: () => void;
  onSwitchUser?: (user: UserProfile) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
}

export const RoleLayout: React.FC<RoleLayoutProps> = ({ user, onLogout, onSwitchUser, activeTab, setActiveTab, children }) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const branches = useMemo(() => localDB.getBranches(), []);
  const demoUsers = useMemo(() => localDB.getUsers(), []);
  const currentBranch = branches.find(b => b.code === user.branch_code) || branches[7]; // default Office HQ

  const roleNavItems: Record<string, { id: string; label: string; icon: any }[]> = {
    admin: [
      { id: 'catalog', label: 'Product & Price Master', icon: Wrench },
      { id: 'employees', label: 'Employee & Roles', icon: Users },
      { id: 'orders', label: 'All Orders & Tracking', icon: Package },
      { id: 'audit', label: 'Price Audit Log', icon: BarChart3 }
    ],
    manager: [
      { id: 'catalog', label: 'Catalog & Landed Costs', icon: Wrench },
      { id: 'staff', label: 'Branch Staff', icon: Users },
      { id: 'orders', label: 'Approve Orders', icon: CheckCircle2 },
      { id: 'inventory', label: 'Branch Stock (F1-M8)', icon: Building2 }
    ],
    dealer: [
      { id: 'catalog', label: 'Dealer Spare Parts', icon: Zap },
      { id: 'cart', label: 'Cart & Checkout', icon: ShoppingCart },
      { id: 'orders', label: 'My Orders & Dispatch', icon: Package },
      { id: 'ledger', label: 'Dues & Balance', icon: DollarSign }
    ],
    accountant: [
      { id: 'catalog', label: 'Base Cost & Margins', icon: Wrench },
      { id: 'ledgers', label: 'Payments & Ledgers', icon: DollarSign },
      { id: 'invoices', label: 'GST Invoices (5%/18%)', icon: FileText },
      { id: 'reports', label: 'GSTR & Reconciliation', icon: BarChart3 }
    ],
    packager: [
      { id: 'queue', label: 'Packing Queue', icon: Package },
      { id: 'items', label: 'SKU Checklist', icon: CheckCircle2 }
    ],
    staff: [
      { id: 'catalog', label: 'Parts Catalog', icon: Wrench }
    ]
  };

  const navItems = roleNavItems[user.role] || roleNavItems.staff;

  const handleRoleSwitch = (newRoleUser: UserProfile) => {
    setShowUserMenu(false);
    if (onSwitchUser) {
      onSwitchUser(newRoleUser);
    } else {
      localDB.setCurrentUser(newRoleUser);
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md pt-safe">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          
          {/* Logo & Role Badge */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
                <Zap className="w-5 h-5 text-amber-300 fill-amber-300" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-white">CAE EV System</span>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-[11px] text-slate-400">Branch: <strong className="text-slate-200">{currentBranch.name} ({currentBranch.code})</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Profile Dropdown & Switcher */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center space-x-3 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-3 py-1.5 rounded-xl transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 font-bold text-xs uppercase">
                {user.full_name.substring(0, 2)}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-bold text-white leading-tight">{user.full_name}</p>
                <p className="text-[10px] text-indigo-400 capitalize">{user.role} {user.branch_code ? `• ${user.branch_code}` : ''}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl py-2 z-50 text-slate-200">
                <div className="px-4 py-3 border-b border-slate-800">
                  <p className="text-xs font-bold text-white">{user.full_name}</p>
                  <p className="text-[11px] text-slate-400">{user.email}</p>
                  <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
                    Role: {user.role}
                  </div>
                </div>

                <div className="px-3 py-2 border-b border-slate-800">
                  <p className="text-[10px] uppercase font-bold text-slate-400 px-2 mb-1">Quick Switch Demo Role</p>
                  <div className="space-y-1">
                    {demoUsers.map(u => (
                      <button
                        key={u.id}
                        onClick={() => handleRoleSwitch(u)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-all ${
                          u.id === user.id ? 'bg-indigo-600/30 text-indigo-200 font-semibold' : 'hover:bg-slate-800 text-slate-300'
                        }`}
                      >
                        <span>{u.full_name}</span>
                        <span className="text-[10px] opacity-75 capitalize">{u.role}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-2">
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Mobile Nav Tabs */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 px-3 py-2 flex overflow-x-auto space-x-1">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 pb-safe text-center text-xs text-slate-500">
        <p>CAE EV Parts &amp; Branch Distribution Management System</p>
      </footer>
    </div>
  );
};
