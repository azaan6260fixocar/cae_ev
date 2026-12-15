import React, { useState } from 'react';
import { INITIAL_USERS } from '../data/seedData';
import { localDB, supabase } from '../lib/supabase';
import { UserProfile } from '../types';
import { Shield, Zap, Wrench, DollarSign, Package, Users, LogIn } from 'lucide-react';

interface LoginProps {
  onLogin: (user: UserProfile) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const users = localDB.getUsers();

  const handleDemoLogin = (user: UserProfile) => {
    localDB.setCurrentUser(user);
    onLogin(user);
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (supabase) {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }
      if (data.user) {
        // Fetch profile
        const { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile) {
          localDB.setCurrentUser(profile);
          onLogin(profile);
          setLoading(false);
          return;
        }

        setError(
          profileError
            ? `Supabase signed in (${data.user.email}), but reading user_profiles failed: ${profileError.message}`
            : `Supabase signed in (${data.user.email}), but no row exists in public.user_profiles for user ID ${data.user.id}. Insert your admin row into user_profiles first.`
        );
        setLoading(false);
        return;
      }
    }

    // Fallback matching in local users
    const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (matched) {
      localDB.setCurrentUser(matched);
      onLogin(matched);
    } else {
      setError('User not found or invalid credentials. Use Demo Mode cards below for instant testing!');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col justify-center items-center p-4">
      <div className="max-w-4xl w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 text-slate-100">
        
        {/* Left Branding Panel */}
        <div className="md:col-span-5 p-8 flex flex-col justify-between bg-gradient-to-br from-indigo-600 to-blue-700">
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-white shadow-inner">
                <Zap className="w-7 h-7 text-amber-300 fill-amber-300" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">CAE EV System</h1>
                <p className="text-xs text-indigo-200">Spare Parts & Branch Distribution</p>
              </div>
            </div>
            
            <h2 className="text-2xl font-extrabold text-white mb-3 leading-snug">
              Dynamic Pricing & Multi-Role Operations
            </h2>
            <p className="text-sm text-indigo-100/90 leading-relaxed">
              Manage 206+ EV spare parts, real-time GST & transport pricing across branches (Kamour, Sasaram, Darbhanga, Arwal, Lahariasarai, Office HQ), dealer orders, packager queues, and accounting ledgers.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/20 text-xs text-indigo-200">
            <p>Checkpoint 1–4 Fully Implemented</p>
            <p className="font-semibold text-white mt-1">Supabase & LocalStorage Hybrid Engine</p>
          </div>
        </div>

        {/* Right Form & Quick Role Switcher Panel */}
        <div className="md:col-span-7 p-8 bg-slate-900/80 flex flex-col justify-center">
          <h3 className="text-xl font-bold text-white mb-2">Sign in to your Dashboard</h3>
          <p className="text-xs text-slate-400 mb-6">Enter your credentials or pick any role below for instant demo access.</p>

          {error && (
            <div className="mb-4 p-3 bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@cae.ev"
                className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white font-medium rounded-xl text-sm shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center space-x-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-700"></div></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-slate-900 px-3 text-slate-400">Instant Demo Role Switcher</span></div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {users.map(u => {
              const roleIcons: Record<string, any> = {
                admin: <Shield className="w-4 h-4 text-rose-400" />,
                manager: <Users className="w-4 h-4 text-amber-400" />,
                dealer: <Zap className="w-4 h-4 text-emerald-400" />,
                accountant: <DollarSign className="w-4 h-4 text-blue-400" />,
                packager: <Package className="w-4 h-4 text-purple-400" />
              };

              return (
                <button
                  key={u.id}
                  onClick={() => handleDemoLogin(u)}
                  className="flex items-center space-x-2.5 p-3 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 hover:border-indigo-500/50 rounded-xl text-left transition-all group"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-700/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                    {roleIcons[u.role] || <Wrench className="w-4 h-4 text-slate-300" />}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-semibold text-white truncate">{u.full_name}</p>
                    <p className="text-[10px] text-indigo-400 capitalize">{u.role} {u.branch_code ? `(${u.branch_code})` : ''}</p>
                  </div>
                </button>
              );
            })}
          </div>

        </div>

      </div>
    </div>
  );
};
