import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Globe, Image, LogOut, Settings, ShieldCheck, Terminal } from 'lucide-react';
import { loadCachedSettings } from '../settings';

const Navbar = ({ onLogout }) => {
  const location = useLocation();
  const [settings, setSettings] = useState(loadCachedSettings());

  useEffect(() => {
    const onStorage = () => setSettings(loadCachedSettings());
    window.addEventListener('storage', onStorage);
    const interval = setInterval(onStorage, 2000);
    return () => {
      window.removeEventListener('storage', onStorage);
      clearInterval(interval);
    };
  }, []);

  const navItems = [
    { name: 'Console', path: '/', icon: <LayoutDashboard size={18} /> },
    { name: 'Engines', path: '/websites', icon: <Globe size={18} /> },
    { name: 'Applications', path: '/applications', icon: <ShieldCheck size={18} /> },
    { name: 'Queue', path: '/queue', icon: <Terminal size={18} /> },
    { name: 'Captcha', path: '/captcha', icon: <Image size={18} /> },
    { name: 'Logs', path: '/logs', icon: <Terminal size={18} /> },
    { name: 'Settings', path: '/settings', icon: <Settings size={18} /> },
  ];

  return (
    <nav className="bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center space-x-12">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="bg-blue-600 p-2 rounded-xl group-hover:scale-110 transition-transform shadow-lg shadow-blue-600/20">
                <ShieldCheck size={24} className="text-white" />
              </div>
              <span className="text-xl font-bold tracking-tighter text-white">
                {settings.brand_short}
              </span>
            </Link>
            
            <div className="hidden md:flex items-center space-x-2">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-300 ${
                    location.pathname === item.path
                      ? 'bg-blue-600/10 text-blue-500 border border-blue-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6">
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-tighter">System Online</span>
              </div>
              
              <button
                onClick={onLogout}
                className="flex items-center gap-2 text-slate-500 hover:text-red-400 font-bold text-[10px] uppercase tracking-widest transition-colors group"
              >
                <LogOut size={16} className="group-hover:-translate-x-1 transition-transform" />
                <span className="hidden sm:inline">Terminate Session</span>
              </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
