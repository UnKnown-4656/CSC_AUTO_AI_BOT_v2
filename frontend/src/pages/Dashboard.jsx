import { useEffect, useState } from 'react';
import api from '../api';
import { Search, RefreshCw, CheckCircle, Clock, AlertCircle, LayoutDashboard, Database, Activity, FileText } from 'lucide-react';
import WhatsAppStatus from '../components/WhatsAppStatus';

const Dashboard = () => {
  const [applications, setApplications] = useState([]);
  const [systemStats, setSystemStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/applications');
      setApplications(res.data || []);
      const statsRes = await api.get('/admin/stats');
      setSystemStats(statsRes.data || null);
    } catch (err) {
      console.error('Error fetching applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const filteredApps = applications.filter(app => 
    (app.application_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app.phone || '').includes(searchTerm)
  );

  const stats = [
    { label: 'Total Tasks', value: applications.length, icon: FileText, color: 'text-blue-500' },
    { label: 'Completed', value: applications.filter(a => (a.status || '').toLowerCase().includes('success') || (a.status || '').toLowerCase().includes('delivered')).length, icon: CheckCircle, color: 'text-emerald-500' },
    { label: 'Pending', value: systemStats?.queued_tasks ?? applications.filter(a => (a.status || '').toLowerCase() === 'pending').length, icon: Clock, color: 'text-amber-500' },
    { label: 'CAPTCHAs', value: systemStats?.pending_captcha ?? 0, icon: Activity, color: 'text-indigo-500' },
  ];

  const getStatusIcon = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'success': return <CheckCircle className="text-emerald-500" size={16} />;
      case 'pending': return <Clock className="text-amber-500" size={16} />;
      default: return <AlertCircle className="text-blue-500" size={16} />;
    }
  };

  return (
    <div className="space-y-12 animate-fade-in pb-20 max-w-[1200px] mx-auto px-4">
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pt-8">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-1 bg-blue-500 rounded-full"></div>
            <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em]">Operations Center</span>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter uppercase italic leading-none">
            Nexus<span className="text-blue-500 not-italic">OS</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4 bg-white/[0.02] p-2 rounded-2xl border border-white/5 backdrop-blur-md">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-blue-400 transition-colors" size={16} />
            <input
              type="text"
              placeholder="Query Database..."
              className="bg-transparent border-none focus:ring-0 pl-12 pr-4 w-full md:w-64 h-10 text-xs font-bold text-white uppercase tracking-widest placeholder:text-slate-700"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={fetchApplications}
            disabled={loading}
            className="h-10 w-10 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-xl transition-all shadow-lg shadow-blue-600/20 active:scale-90 disabled:opacity-50"
          >
            <RefreshCw size={16} className={`${loading ? 'animate-spin' : ''} text-white`} />
          </button>
        </div>
      </div>

      {/* Primary Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-12">
        <div className="space-y-12">
          {/* Metrics */}
          <div className="grid grid-cols-2 gap-6">
            {stats.map((stat, i) => (
                <div key={i} className="glass-panel p-8 flex flex-col gap-6 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/[0.02] rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150 duration-700"></div>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-slate-900 border border-white/5 ${stat.color} shadow-xl relative z-10`}>
                        <stat.icon size={24} />
                    </div>
                    <div className="relative z-10">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-1">{stat.label}</p>
                        <h3 className="text-5xl font-bold text-white tabular-nums tracking-tighter">{stat.value}</h3>
                    </div>
                </div>
            ))}
          </div>

          {/* Stream Feed */}
          <div className="space-y-6">
            <div className="flex items-center gap-4 ml-2">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">Live Stream Feed</h2>
            </div>
            
            <div className="space-y-4">
                {loading ? (
                  Array(3).fill(0).map((_, i) => (
                      <div key={i} className="glass-panel p-8 animate-pulse border-white/5">
                        <div className="h-8 bg-white/5 rounded-xl w-3/4 mb-4"></div>
                        <div className="h-4 bg-white/5 rounded-lg w-1/2"></div>
                      </div>
                  ))
                ) : filteredApps.length > 0 ? (
                  filteredApps.map((app) => (
                      <div key={app.id} className="glass-panel p-8 hover:bg-white/[0.01] transition-all flex flex-col md:flex-row md:items-center justify-between gap-8 group">
                          <div className="space-y-2">
                              <h3 className="text-2xl font-bold text-white tracking-tighter font-mono group-hover:text-blue-400 transition-colors">
                                  {app.application_number || 'NULL_SEQUENCE'}
                              </h3>
                              <div className="flex items-center gap-4">
                                <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">ID: {app.phone}</span>
                                <div className="w-1 h-1 rounded-full bg-slate-800"></div>
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{app.customer_name || 'Generic User'}</span>
                              </div>
                          </div>

                          <div className={`px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border transition-all duration-500 ${
                            (app.status || '').toLowerCase() === 'success' 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.05)]' 
                            : 'bg-blue-500/10 border-blue-500/20 text-blue-400 shadow-[0_0_30px_rgba(59,130,246,0.05)]'
                          }`}>
                              {app.status}
                          </div>
                      </div>
                  ))
                ) : (
                  <div className="glass-panel p-20 text-center border-dashed border-white/5">
                      <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.5em]">No Data Detected</p>
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Sidebar Diagnostics */}
        <div className="h-fit sticky top-12">
          <WhatsAppStatus />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
