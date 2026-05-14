import { useEffect, useState } from 'react';
import api from '../api';
import { 
    RefreshCw, AlertCircle, CheckCircle2, 
    Activity, Lightbulb, Trash2, ShieldAlert,
    Timer, BarChart3, ChevronRight, Zap
} from 'lucide-react';

const AutomationQueue = () => {
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchQueue = async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/automation/queue');
            setQueue(res.data || []);
        } catch (err) {
            console.error('Error fetching queue:', err);
        } finally {
            setLoading(false);
        }
    };

    const clearFailures = async () => {
        if (window.confirm("This will remove all failed task logs. New tasks will still be created by the scheduler. Proceed?")) {
            try {
                await api.delete('/admin/automation/queue');
                fetchQueue();
            } catch {
                alert("Failed to clear queue");
            }
        }
    };

    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 10000);
        return () => clearInterval(interval);
    }, []);

    const getStatusStyle = (status) => {
        switch (status) {
            case 'pending': return 'status-pending';
            case 'processing': return 'status-processing';
            case 'completed': return 'status-completed';
            case 'failed': return 'status-failed';
            default: return 'status-badge bg-slate-500/10 text-slate-400';
        }
    };

    const getSmartSuggestion = (error) => {
        if (!error) return null;
        if (error.includes('Timeout') && error.includes('visible')) {
            return "Element not found. Move your result XPath to the 'Final Result Extraction' emerald box in Website Settings.";
        }
        if (error.includes('Unexpected token "/"')) {
            return "Old code detected. Please RESTART your backend server immediately to apply the XPath fix.";
        }
        if (error.includes('Captcha timeout')) {
            return "CAPTCHA Center timeout. Please keep the dashboard open when automation is running.";
        }
        return "Verify your XPath selectors. The website layout might have changed.";
    };

    const stats = {
        pending: queue.filter(q => q.status === 'pending').length,
        processing: queue.filter(q => q.status === 'processing').length,
        completed: queue.filter(q => q.status === 'completed').length,
        failed: queue.filter(q => q.status === 'failed').length
    };

    return (
        <div className="space-y-10 animate-fade-in pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
                        <BarChart3 className="text-blue-500" size={32} />
                        Mission Control
                    </h1>
                    <p className="text-slate-400 mt-1 uppercase text-[10px] font-black tracking-[0.3em]">Sequential Automation Pipeline</p>
                </div>
                <div className="flex items-center gap-4">
                    {stats.failed > 0 && (
                        <button 
                            onClick={clearFailures}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-xs font-bold transition-all"
                        >
                            <Trash2 size={16} /> Clear Failures
                        </button>
                    )}
                    <button 
                        onClick={fetchQueue}
                        disabled={loading}
                        className="p-3 glass-panel hover:bg-white/5 transition-all group"
                    >
                        <RefreshCw size={20} className={`${loading ? 'animate-spin' : ''} text-blue-500 group-hover:scale-110`} />
                    </button>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    { label: 'Queued', val: stats.pending, icon: Timer, color: 'blue' },
                    { label: 'Active', val: stats.processing, icon: Activity, color: 'amber' },
                    { label: 'Success', val: stats.completed, icon: CheckCircle2, color: 'emerald' },
                    { label: 'Faults', val: stats.failed, icon: ShieldAlert, color: 'red' }
                ].map((stat, i) => (
                    <div key={i} className={`glass-panel p-6 border-${stat.color}-500/10`}>
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-2 bg-${stat.color}-500/10 text-${stat.color}-500 rounded-lg`}>
                                <stat.icon size={20} />
                            </div>
                            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{stat.label}</span>
                        </div>
                        <div className="text-3xl font-bold text-white font-mono tracking-tighter">{stat.val}</div>
                    </div>
                ))}
            </div>

            {/* Main Queue Table */}
            <div className="glass-panel overflow-hidden border-white/5 shadow-2xl">
                <div className="px-8 py-5 bg-white/5 border-b border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex-1">Unit ID</span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex-1">Application Ref</span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex-1 text-center">Engine Status</span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex-1 text-center">Iteration</span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex-1 text-right">Last Signal</span>
                </div>
                <div className="divide-y divide-white/5">
                    {queue.length > 0 ? queue.map((item) => (
                        <div key={item.id} className="px-8 py-6 flex items-center justify-between hover:bg-white/[0.02] transition-all group">
                            <div className="flex-1 flex items-center gap-3">
                                <div className={`w-1.5 h-1.5 rounded-full ${item.status === 'processing' ? 'bg-amber-500 animate-ping' : 'bg-slate-700'}`}></div>
                                <span className="text-sm font-mono text-blue-400">#Q_{item.id.toString().padStart(4, '0')}</span>
                            </div>
                            <div className="flex-1">
                                <span className="text-sm text-slate-200 font-bold bg-white/5 px-2 py-1 rounded border border-white/5">APP_{item.application_id}</span>
                            </div>
                            <div className="flex-1 flex justify-center">
                                <span className={`status-badge ${getStatusStyle(item.status)}`}>
                                    {item.status}
                                </span>
                            </div>
                            <span className="text-xs text-slate-500 flex-1 text-center font-mono">{item.retry_count} <span className="opacity-30">/ 03</span></span>
                            <span className="text-xs text-slate-500 flex-1 text-right font-mono">{new Date(item.created_at).toLocaleTimeString()}</span>
                        </div>
                    )) : (
                        <div className="py-24 text-center flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center text-slate-700">
                                <Zap size={32} />
                            </div>
                            <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">Zero Active Tasks</p>
                        </div>
                    )}
                </div>
            </div>
            
            {/* Fault Analysis Section */}
            {queue.some(q => q.status === 'failed') && (
                <div className="space-y-8 animate-fade-in">
                    <div className="flex items-center gap-3 border-l-4 border-red-500 pl-4">
                        <div>
                            <h3 className="text-xl font-bold text-white">Fault Diagnostics</h3>
                            <p className="text-[10px] text-red-500/70 font-black uppercase tracking-widest">Root Cause Analysis Engaged</p>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-6">
                        {queue.filter(q => q.status === 'failed').map(q => (
                            <div key={q.id} className="glass-panel border-red-500/20 overflow-hidden group hover:border-red-500/40 transition-all">
                                <div className="bg-red-500/5 p-4 border-b border-red-500/10 flex justify-between items-center">
                                    <div className="flex items-center gap-2 text-red-500 text-[10px] font-black uppercase tracking-widest">
                                        <AlertCircle size={14} /> Critical Failure in Task #Q_{q.id}
                                    </div>
                                    <span className="text-[10px] text-red-500/30 font-mono tracking-tighter">TIMESTAMP: {new Date().toISOString()}</span>
                                </div>
                                <div className="p-8 space-y-6">
                                    <div className="relative group/code">
                                        <div className="absolute -top-3 left-4 px-2 bg-[#0b0f1a] text-[8px] font-bold text-slate-600 uppercase tracking-widest border border-white/5 rounded">Raw Stack Trace</div>
                                        <div className="bg-black/60 p-5 rounded-2xl border border-white/5 font-mono text-[11px] text-red-400/80 italic leading-relaxed shadow-inner">
                                            {q.error}
                                        </div>
                                    </div>
                                    
                                    <div className="bg-emerald-500/5 border border-emerald-500/10 p-6 rounded-2xl flex gap-6 items-center shadow-lg shadow-emerald-500/5">
                                        <div className="w-12 h-12 bg-emerald-500/20 text-emerald-500 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/10">
                                            <Lightbulb size={24} className="animate-pulse" />
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] mb-1">Recommended Solution</div>
                                            <p className="text-sm text-slate-200 leading-relaxed font-medium">{getSmartSuggestion(q.error)}</p>
                                        </div>
                                        <div className="ml-auto">
                                            <ChevronRight className="text-emerald-500/30" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AutomationQueue;
