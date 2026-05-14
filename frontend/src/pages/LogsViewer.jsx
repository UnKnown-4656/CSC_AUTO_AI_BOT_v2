import { useEffect, useState } from 'react';
import api from '../api';
import { Terminal, Clock, AlertTriangle, CheckCircle } from 'lucide-react';

const LogsViewer = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/logs/automation');
            setLogs(res.data || []);
        } catch (err) {
            console.error('Error fetching logs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const filteredLogs = logs.filter(log => {
        if (filter === 'all') return true;
        return log.status === filter;
    });

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
                        <Terminal className="text-blue-500" size={32} />
                        Audit Logs
                    </h1>
                    <p className="text-slate-400 mt-1">Detailed history of all system actions and automations</p>
                </div>
                
                <div className="flex items-center gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                    {['all', 'success', 'failure'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                                filter === f ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-white'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="glass-panel overflow-hidden border-white/5">
                <div className="divide-y divide-white/5">
                    {loading ? (
                        Array(8).fill(0).map((_, i) => (
                            <div key={i} className="p-6 animate-pulse bg-white/5 h-16 mb-1"></div>
                        ))
                    ) : filteredLogs.length > 0 ? (
                        filteredLogs.map((log) => (
                            <div key={log.id} className="p-6 flex flex-col md:flex-row md:items-center gap-6 hover:bg-white/5 transition-colors group">
                                <div className="flex items-center gap-4 min-w-[200px]">
                                    <div className={`p-2 rounded-lg ${log.status === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                                        {log.status === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Application ID</div>
                                        <div className="text-sm font-bold text-white">#{log.application_id || 'SYSTEM'}</div>
                                    </div>
                                </div>

                                <div className="flex-1">
                                    <div className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1">{log.action}</div>
                                    <p className="text-sm text-slate-300 font-mono line-clamp-1 group-hover:line-clamp-none transition-all duration-500">
                                        {log.details}
                                    </p>
                                </div>

                                <div className="text-right min-w-[150px]">
                                    <div className="flex items-center justify-end gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                        <Clock size={10} />
                                        {new Date(log.timestamp).toLocaleDateString()}
                                    </div>
                                    <div className="text-xs text-slate-400 font-mono">
                                        {new Date(log.timestamp).toLocaleTimeString()}
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="py-24 text-center text-slate-600">
                            <p>No audit logs found for the selected filter.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LogsViewer;
