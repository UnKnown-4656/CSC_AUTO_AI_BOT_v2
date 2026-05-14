import { useEffect, useState } from 'react';
import api from '../api';
import { RefreshCw, Check, ArrowRight, Image as ImageIcon, ShieldAlert, Zap } from 'lucide-react';

const CaptchaSolving = () => {
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [solutions, setSolutions] = useState({});

    const fetchQueue = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/captcha-queue');
            setQueue(response.data || []);
        } catch (err) {
            console.error('Error fetching captcha queue:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 5000); // Polling for new captchas
        return () => clearInterval(interval);
    }, []);

    const handleSolve = async (id) => {
        try {
            await api.post('/admin/solve-captcha', { id, solution: solutions[id] });
            setQueue(queue.filter(q => q.id !== id));
            const newSolutions = { ...solutions };
            delete newSolutions[id];
            setSolutions(newSolutions);
        } catch {
            alert('Error submitting solution');
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
                        <ImageIcon className="text-blue-500" size={32} />
                        CAPTCHA Center
                    </h1>
                    <p className="text-slate-400 mt-1">Manual intervention required for security verification</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full">
                        <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></div>
                        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-tighter">Human Input Required</span>
                    </div>
                    <button 
                        onClick={fetchQueue}
                        className="p-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-all group"
                    >
                        <RefreshCw size={20} className={`${loading ? 'animate-spin' : ''} text-blue-500 group-hover:scale-110`} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {loading && queue.length === 0 ? (
                    Array(3).fill(0).map((_, i) => (
                        <div key={i} className="glass-panel p-8 animate-pulse h-80"></div>
                    ))
                ) : queue.length > 0 ? (
                    queue.map((item) => (
                        <div key={item.id} className="glass-panel overflow-hidden border-amber-500/20 group hover:border-amber-500/40 transition-all">
                            <div className="p-4 bg-amber-500/5 border-b border-white/5 flex justify-between items-center">
                                <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                                    <ShieldAlert size={12} />
                                    Security Check #Q-{item.id}
                                </span>
                                <span className="text-[10px] font-bold text-slate-500 uppercase font-mono">{new Date(item.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div className="p-8 space-y-8">
                                <div className="bg-white/5 rounded-2xl overflow-hidden border border-white/5 flex items-center justify-center p-6 min-h-[120px] shadow-inner">
                                    <img 
                                        src={`http://localhost:5000/${item.screenshot}`} 
                                        alt="Captcha" 
                                        className="max-h-24 object-contain contrast-150 brightness-110 drop-shadow-2xl scale-110"
                                        onError={(e) => { e.target.src = 'https://via.placeholder.com/200x80?text=Image+Load+Error'; }}
                                    />
                                </div>
                                <div className="space-y-4">
                                    <div className="relative">
                                        <Zap className="absolute left-4 top-4 text-amber-500" size={16} />
                                        <input
                                            type="text"
                                            placeholder="Enter verification text..."
                                            className="input-field pl-12 text-center text-xl font-bold tracking-[0.4em] uppercase border-white/10 focus:border-amber-500/50"
                                            value={solutions[item.id] || ''}
                                            onChange={(e) => setSolutions({...solutions, [item.id]: e.target.value.toUpperCase()})}
                                            onKeyPress={(e) => e.key === 'Enter' && solutions[item.id] && handleSolve(item.id)}
                                            autoFocus
                                        />
                                    </div>
                                    <button 
                                        onClick={() => handleSolve(item.id)}
                                        className="w-full bg-amber-500 hover:bg-amber-400 text-black font-extrabold py-4 rounded-xl flex items-center justify-center gap-3 transition-all shadow-lg shadow-amber-500/20 active:scale-95 disabled:opacity-50 disabled:grayscale"
                                        disabled={!solutions[item.id]}
                                    >
                                        <span>SUBMIT & RESUME ENGINE</span>
                                        <ArrowRight size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full py-32 text-center glass-panel border-dashed border-white/10">
                        <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Check size={40} className="text-emerald-500" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Systems Secure</h3>
                        <p className="text-slate-500">No CAPTCHAs pending. Automation engine is running smoothly.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CaptchaSolving;
