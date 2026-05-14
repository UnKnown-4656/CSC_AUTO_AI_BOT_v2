import { useEffect, useState } from 'react';
import { Save, Settings, ShieldCheck, Sparkles } from 'lucide-react';
import api from '../api';
import { cacheSettings, defaultSettings } from '../settings';

const SettingsPage = () => {
  const [settings, setSettings] = useState(defaultSettings);
  const [serviceDraft, setServiceDraft] = useState(defaultSettings.services.join('\n'));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/admin/settings');
        const next = { ...defaultSettings, ...(res.data || {}) };
        setSettings(next);
        setServiceDraft((next.services || []).join('\n'));
        cacheSettings(next);
      } catch (err) {
        setMessage(err.message || 'Unable to load settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const update = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const payload = {
        ...settings,
        services: serviceDraft.split('\n').map((item) => item.trim()).filter(Boolean),
      };
      const res = await api.put('/admin/settings', payload);
      const next = { ...defaultSettings, ...(res.data || payload) };
      setSettings(next);
      setServiceDraft((next.services || []).join('\n'));
      cacheSettings(next);
      setMessage('Settings saved. WhatsApp replies will use the new text immediately.');
    } catch (err) {
      setMessage(err.message || 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-12 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 border-b border-white/5 pb-8">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-400">
              <Settings size={32} />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight uppercase italic">
              Core<span className="text-blue-500 not-italic">Settings</span>
            </h1>
          </div>
          <p className="text-slate-500 font-medium tracking-wide uppercase text-xs">Environment configuration and protocol definitions</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-10">
        <div className="space-y-10">
          <section className="glass-panel p-10 space-y-8 border-white/5 rounded-3xl">
            <div className="flex items-center gap-4 mb-2">
              <div className="w-1.5 h-6 bg-blue-500 rounded-full"></div>
              <h2 className="text-xl font-bold text-white tracking-tight">Identity & Branding</h2>
            </div>
            
            {message && (
              <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 px-6 py-4 text-sm text-blue-200 animate-fade-in flex items-center gap-3">
                <Sparkles size={18} className="text-blue-400" />
                {message}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Enterprise Name</label>
                <input className="input-field h-14 bg-white/5 border-white/10 rounded-2xl focus:ring-4 focus:ring-blue-500/10" value={settings.business_name} onChange={(e) => update('business_name', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">System Codename</label>
                <input className="input-field h-14 bg-white/5 border-white/10 rounded-2xl focus:ring-4 focus:ring-blue-500/10" value={settings.brand_short} onChange={(e) => update('brand_short', e.target.value.toUpperCase())} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Support Uplink</label>
                <input className="input-field h-14 bg-white/5 border-white/10 rounded-2xl focus:ring-4 focus:ring-blue-500/10" value={settings.support_phone} onChange={(e) => update('support_phone', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Primary Spectrum</label>
                <div className="flex gap-4">
                  <input className="h-14 w-20 rounded-2xl border border-white/10 bg-white/5 p-2 cursor-pointer" type="color" value={settings.primary_color} onChange={(e) => update('primary_color', e.target.value)} />
                  <input className="input-field h-14 bg-white/5 border-white/10 rounded-2xl font-mono uppercase" value={settings.primary_color} onChange={(e) => update('primary_color', e.target.value)} />
                </div>
              </div>
            </div>
          </section>

          <section className="glass-panel p-10 space-y-8 border-white/5 rounded-3xl">
            <div className="flex items-center gap-4 mb-2">
              <div className="w-1.5 h-6 bg-purple-500 rounded-full"></div>
              <h2 className="text-xl font-bold text-white tracking-tight">AI & Neural Protocols</h2>
            </div>

            <div className="flex items-center justify-between p-6 bg-white/5 rounded-2xl border border-white/5">
              <div className="space-y-1">
                <h3 className="font-bold text-white">AI Response Module</h3>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Enable automated neural reasoning for customer queries</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer group">
                <input type="checkbox" className="sr-only peer" checked={settings.ai_enabled} onChange={(e) => update('ai_enabled', e.target.checked)} />
                <div className="w-14 h-7 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-7 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-slate-400 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Inference Model</label>
                <input className="input-field h-14 bg-white/5 border-white/10 rounded-2xl font-mono" value={settings.ai_model} onChange={(e) => update('ai_model', e.target.value)} placeholder="e.g. gemma3:1b" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Neural Core Memory (System Prompt)</label>
              <textarea className="input-field h-48 bg-white/5 border-white/10 rounded-2xl font-mono text-sm leading-relaxed resize-none focus:ring-4 focus:ring-blue-500/10" value={settings.ai_system_prompt} onChange={(e) => update('ai_system_prompt', e.target.value)} />
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">Defines personality, constraints, and operational memory</p>
            </div>
          </section>

          <section className="glass-panel p-10 space-y-8 border-white/5 rounded-3xl">
            <div className="flex items-center gap-4 mb-2">
              <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
              <h2 className="text-xl font-bold text-white tracking-tight">Response Templates</h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Initial Handshake (Welcome)</label>
                <textarea className="input-field h-24 bg-white/5 border-white/10 rounded-2xl resize-none" value={settings.welcome_message} onChange={(e) => update('welcome_message', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Status Query Hint</label>
                <textarea className="input-field h-24 bg-white/5 border-white/10 rounded-2xl resize-none" value={settings.status_hint} onChange={(e) => update('status_hint', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Service Catalog (One per line)</label>
                <textarea className="input-field h-64 bg-white/5 border-white/10 rounded-2xl font-mono text-sm leading-relaxed resize-none" value={serviceDraft} onChange={(e) => setServiceDraft(e.target.value)} />
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-8 h-fit sticky top-28">
          <div className="glass-panel p-8 border-white/5 rounded-3xl space-y-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 rounded-2xl text-purple-400">
                <Sparkles size={24} />
              </div>
              <div>
                <h2 className="font-bold text-white tracking-tight text-lg">Holographic Preview</h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Live customer view</p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/5 bg-black/40 p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500"></div>
              <p className="font-black text-white text-xs uppercase tracking-[0.2em] mb-6 opacity-50">Incoming_Transmission</p>
              <div className="space-y-4">
                <p className="font-bold text-blue-400 text-lg">{settings.business_name} services:</p>
                <div className="space-y-2">
                  {serviceDraft.split('\n').filter(Boolean).map((service, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-sm text-slate-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500/50"></div>
                      {service}
                    </div>
                  ))}
                </div>
                <div className="pt-4 mt-4 border-t border-white/5">
                  <p className="text-sm text-purple-300 italic leading-relaxed">{settings.status_hint}</p>
                </div>
              </div>
            </div>

            <button type="submit" disabled={saving || loading} className="w-full h-16 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-sm transition-all shadow-[0_10px_30px_rgba(37,99,235,0.3)] hover:shadow-[0_15px_40px_rgba(37,99,235,0.4)] hover:-translate-y-1 disabled:opacity-50 disabled:translate-y-0 flex items-center justify-center gap-3 group">
              {saving ? (
                <RefreshCw size={20} className="animate-spin" />
              ) : (
                <Save size={20} className="group-hover:scale-110 transition-transform" />
              )}
              {saving ? 'Syncing...' : 'Deploy Changes'}
            </button>
            
            <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/10 flex items-start gap-3">
              <ShieldCheck size={18} className="text-blue-500 shrink-0 mt-0.5" />
              <p className="text-[10px] text-blue-300/70 font-bold uppercase tracking-widest leading-relaxed">
                Changes are persistent and encrypted in the neural database. Local cache synchronized.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default SettingsPage;
