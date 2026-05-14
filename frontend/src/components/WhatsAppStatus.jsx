import { useState, useEffect } from 'react';
import api from '../api';
import { QrCode, CheckCircle, AlertCircle, RefreshCw, MessageSquare } from 'lucide-react';
import QRCode from 'react-qr-code';

const WhatsAppStatus = () => {
  const [status, setStatus] = useState('loading');
  const [qr, setQr] = useState(null);
  const [loading, setLoading] = useState(false);

  const checkStatus = async () => {
    try {
      const res = await api.get('/admin/whatsapp/status');
      const botData = res.data.data;
      
      // If backend reports unreachable bot, handle it
      if (!res.data.success) {
        setStatus('offline');
        return;
      }

      setStatus(botData.status);
      
      // Always try to fetch QR if we are not connected
      if (botData.status !== 'connected') {
        fetchQr();
      }
    } catch (err) {
      console.error('Failed to fetch WhatsApp status:', err);
      setStatus('offline');
    }
  };

  const fetchQr = async () => {
    try {
      const res = await api.get('/admin/whatsapp/qr');
      if (res.data.success && res.data.data.qr) {
        setQr(res.data.data.qr);
      }
    } catch (err) {
      // Don't log 404s as errors
    }
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 5000); // Check every 5s for faster feedback
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    if (status === 'disconnected') {
      try {
        await api.post('/admin/whatsapp/reinit');
      } catch (err) {
        console.error('Failed to trigger re-init:', err);
      }
    }
    await checkStatus();
    setLoading(false);
  };

  const handleReset = async () => {
    setLoading(true);
    try {
      await api.post('/admin/whatsapp/reinit');
      setQr(null);
      setStatus('initializing');
    } catch (err) {
      console.error('Failed to reset bot:', err);
    }
    setLoading(false);
  };

  return (
    <div className="glass-panel p-8 flex flex-col h-full min-h-[400px] relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full -mr-32 -mt-32 transition-all group-hover:bg-blue-600/10 duration-1000"></div>
      
      <div className="flex items-center justify-between relative z-10 mb-8">
        <div className="flex items-center gap-4">
          <div className={`p-4 rounded-2xl ${status === 'connected' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-400'} transition-colors duration-500`}>
            <MessageSquare size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">WhatsApp Uplink</h3>
            <div className="flex items-center gap-2 mt-1">
              <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'} shadow-[0_0_10px_rgba(0,0,0,0.5)]`}></div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{status.replace('_', ' ')}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleReset}
            title="Reset Connection"
            className="p-3 bg-white/5 hover:bg-red-500/10 rounded-xl transition-all border border-white/5 text-slate-500 hover:text-red-400"
          >
            <RefreshCw size={18} />
          </button>
          <button 
            onClick={handleRefresh} 
            disabled={loading}
            className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all active:scale-95 disabled:opacity-50 border border-white/5"
          >
            <RefreshCw size={18} className={`${loading ? 'animate-spin' : ''} text-slate-300`} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative z-10 py-4">
        {status === 'connected' ? (
          <div className="text-center space-y-6 animate-fade-in">
            <div className="w-24 h-24 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20 shadow-[0_0_50px_rgba(16,185,129,0.1)]">
              <CheckCircle className="text-emerald-500" size={48} />
            </div>
            <div className="space-y-2">
              <p className="text-xl font-bold text-white tracking-tight">System Online</p>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-[0.2em]">All nodes operational</p>
            </div>
          </div>
        ) : qr ? (
          <div className="animate-fade-in flex flex-col items-center w-full space-y-6">
            <div className="p-6 bg-white rounded-[2rem] shadow-2xl border-8 border-slate-900/50 premium-glow">
              <QRCode value={qr} size={200} level="M" />
            </div>
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full">
                <QrCode size={14} className="text-blue-400" />
                <span className="text-xs font-bold text-blue-100 uppercase tracking-widest">Scan to Connect</span>
              </div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.1em] leading-relaxed">
                Open WhatsApp &gt; Settings &gt; Linked Devices
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-8 animate-fade-in w-full max-w-[200px]">
            <div className="relative">
              <div className="w-20 h-20 bg-blue-500/5 rounded-full flex items-center justify-center mx-auto border border-blue-500/10">
                <RefreshCw className="text-blue-500/40 animate-spin" size={32} />
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500/50 w-2/3 animate-pulse"></div>
              </div>
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
                {status === 'offline' ? 'Gateway Unreachable' : 'Awaiting Handshake...'}
              </p>
              {status === 'offline' && (
                <p className="text-[8px] text-red-500/50 font-bold uppercase">Check if Bot is running</p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center relative z-10">
        <div className="flex flex-col gap-1">
          <span className="text-[9px] font-black text-slate-700 uppercase tracking-widest">Protocol</span>
          <span className="text-[10px] font-bold text-slate-400">Secure WebSocket</span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[9px] font-black text-slate-700 uppercase tracking-widest">Version</span>
          <span className="text-[10px] font-bold text-blue-500/60">v4.2.0-LTS</span>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppStatus;
