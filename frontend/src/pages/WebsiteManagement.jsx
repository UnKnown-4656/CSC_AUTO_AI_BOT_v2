import { useEffect, useState } from 'react';
import api from '../api';
import { 
    Plus, Trash2, Edit3, Globe, Settings, 
    X, Shield, Cpu, ExternalLink, CheckCircle, Info, 
    Zap, MousePointer2, ClipboardCheck, AlertTriangle 
} from 'lucide-react';

const WebsiteManagement = () => {
    const [websites, setWebsites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [error, setError] = useState('');
    const [editingSite, setEditingSite] = useState(null);

    const initialSiteState = {
        name: '',
        url: '',
        workflow_type: 'single_input',
        required_fields: 'id, dob',
        xpath_config: {
            fields: {
                id: '',
                dob: '',
                ci: ''
            },
            buttons: { submit: '' },
            captcha_image: '',
            result_selector: ''
        },
        captcha_enabled: true
    };

    const [newSite, setNewSite] = useState(initialSiteState);

    const fetchWebsites = async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/websites');
            setWebsites(res.data || []);
        } catch (err) {
            console.error('Error fetching websites:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWebsites();
    }, []);

    const handleAddField = (type) => {
        let fieldName;
        if (type === 'app') fieldName = 'id';
        else if (type === 'dob') fieldName = 'dob';
        else if (type === 'captcha') fieldName = 'ci';
        else fieldName = prompt("Enter custom field key:");

        if (fieldName) {
            setNewSite({
                ...newSite,
                xpath_config: {
                    ...newSite.xpath_config,
                    fields: { ...newSite.xpath_config.fields, [fieldName.trim()]: '' }
                }
            });
        }
    };

    const handleEdit = (site) => {
        setEditingSite(site);
        setNewSite({
            ...site,
            required_fields: site.required_fields ? site.required_fields.join(', ') : '',
            xpath_config: site.xpath_config || initialSiteState.xpath_config
        });
        setShowAddModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this engine?")) {
            try {
                await api.delete(`/admin/websites/${id}`);
                fetchWebsites();
            } catch {
                alert("Failed to delete engine");
            }
        }
    };

    const handleAddWebsite = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const siteToSubmit = {
                ...newSite,
                required_fields: newSite.required_fields.split(',').map(f => f.trim()).filter(f => f !== '')
            };

            if (editingSite) {
                await api.put(`/admin/websites/${editingSite.id}`, siteToSubmit);
            } else {
                await api.post('/admin/websites', siteToSubmit);
            }

            setShowAddModal(false);
            setEditingSite(null);
            setNewSite(initialSiteState);
            fetchWebsites();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Error saving website');
        }
    };

    const closeModal = () => {
        setShowAddModal(false);
        setEditingSite(null);
        setNewSite(initialSiteState);
    };

    return (
        <div className="space-y-10 animate-fade-in text-slate-200">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
                        <Cpu className="text-blue-500" size={32} />
                        Automation Engines
                    </h1>
                    <p className="text-slate-400 mt-1">Deploy and configure universal governmental scrapers</p>
                </div>
                <button 
                    onClick={() => setShowAddModal(true)} 
                    className="group bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                >
                    <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                    <span>Create New Engine</span>
                </button>
            </div>

            {/* Quick Tips */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-500/5 border border-blue-500/10 p-4 rounded-xl flex gap-3">
                    <Info className="text-blue-500 shrink-0" size={20} />
                    <p className="text-xs text-slate-400">Use <code className="text-blue-400 font-mono">id</code> for Application or Acknowledgement numbers.</p>
                </div>
                <div className="bg-amber-500/5 border border-amber-500/10 p-4 rounded-xl flex gap-3">
                    <AlertTriangle className="text-amber-500 shrink-0" size={20} />
                    <p className="text-xs text-slate-400">Use <code className="text-amber-400 font-mono">ci</code> for the CAPTCHA text box selector.</p>
                </div>
                <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl flex gap-3">
                    <CheckCircle className="text-emerald-500 shrink-0" size={20} />
                    <p className="text-xs text-slate-400">Put the final status message XPath in the <span className="text-emerald-400 font-bold underline">Result</span> box.</p>
                </div>
            </div>

            {/* Grid of Engines */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    Array(3).fill(0).map((_, i) => (
                        <div key={i} className="glass-panel h-64 animate-pulse"></div>
                    ))
                ) : websites.length > 0 ? (
                    websites.map((site) => (
                        <div key={site.id} className="glass-panel group relative overflow-hidden flex flex-col hover:border-blue-500/40 transition-all border-white/5">
                            <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-6">
                                    <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500 group-hover:scale-110 transition-transform">
                                        <Globe size={24} />
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-white/5 text-blue-400 border border-blue-500/20 rounded-lg">
                                            {site.workflow_type.replace('_', ' ')}
                                        </span>
                                        {site.captcha_enabled && (
                                            <span className="text-[8px] font-black text-amber-500 uppercase tracking-tighter">Captcha Protected</span>
                                        )}
                                    </div>
                                </div>
                                
                                <h3 className="text-2xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">{site.name}</h3>
                                <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
                                    <ExternalLink size={12} className="text-blue-500" />
                                    <span className="truncate max-w-[200px]">{site.url}</span>
                                </div>

                                <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-1">Inputs</span>
                                        <div className="flex flex-wrap gap-1">
                                            {site.required_fields?.map(f => (
                                                <span key={f} className="text-[9px] px-1.5 py-0.5 bg-white/5 rounded border border-white/5 text-slate-300 font-mono">{f}</span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-1">Engine Health</span>
                                        <span className="text-xs text-emerald-500 font-bold flex items-center gap-1">
                                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                                            Operational
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-auto px-6 py-4 bg-white/5 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                                <button 
                                    onClick={() => handleEdit(site)}
                                    className="text-xs font-bold text-slate-400 hover:text-white transition-colors flex items-center gap-2 px-3 py-1.5 hover:bg-white/5 rounded-lg"
                                >
                                    <Edit3 size={14} className="text-blue-500" /> Configure
                                </button>
                                <button 
                                    onClick={() => handleDelete(site.id)}
                                    className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2 px-3 py-1.5 hover:bg-red-500/5 rounded-lg"
                                >
                                    <Trash2 size={14} /> Remove
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full py-20 glass-panel text-center flex flex-col items-center gap-4 border-dashed border-white/10">
                        <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center text-slate-700">
                            <Plus size={48} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-400">No Engines Deployed</h3>
                        <p className="text-slate-500 text-sm max-w-xs">Start by adding a website configuration to begin automated tracking.</p>
                        <button onClick={() => setShowAddModal(true)} className="btn-primary mt-4">
                            Deploy First Engine
                        </button>
                    </div>
                )}
            </div>

            {/* Add/Edit Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-[#0b0f1a] border border-white/10 w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col rounded-3xl shadow-2xl">
                        {/* Modal Header */}
                        <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-600/30">
                                    <Settings className="text-white" size={24} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-white tracking-tight">
                                        {editingSite ? `Configure Engine: ${editingSite.name}` : 'Create Automation Engine'}
                                    </h2>
                                    <p className="text-xs text-slate-500 uppercase tracking-widest font-bold mt-0.5">Universal Scraper Settings</p>
                                </div>
                            </div>
                            <button onClick={closeModal} className="p-3 hover:bg-white/10 rounded-2xl transition-all text-slate-400 hover:text-white">
                                <X size={28} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleAddWebsite} className="p-8 overflow-y-auto custom-scrollbar flex-1 grid grid-cols-1 lg:grid-cols-2 gap-12">
                            {error && (
                                <div className="lg:col-span-2 bg-red-500/10 border border-red-500/20 text-red-400 p-5 rounded-2xl flex items-center gap-4">
                                    <AlertTriangle size={24} />
                                    <span className="font-bold">{error}</span>
                                </div>
                            )}

                            {/* Left Column: General Config */}
                            <div className="space-y-10">
                                <section className="space-y-6">
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                                        <h4 className="text-sm font-black text-white uppercase tracking-widest">Base Identity</h4>
                                    </div>
                                    <div className="grid grid-cols-1 gap-6">
                                        <div>
                                            <label className="label-text">Engine Name</label>
                                            <input
                                                type="text" placeholder="e.g. PAN_CARD_BOT" className="input-field"
                                                value={newSite.name} onChange={(e) => setNewSite({...newSite, name: e.target.value.toUpperCase()})} required
                                            />
                                        </div>
                                        <div>
                                            <label className="label-text">Government Portal URL</label>
                                            <input
                                                type="url" placeholder="https://www.track.gov.in" className="input-field"
                                                value={newSite.url} onChange={(e) => setNewSite({...newSite, url: e.target.value})} required
                                            />
                                        </div>
                                        <div>
                                            <label className="label-text">Automation Mode</label>
                                            <div className="grid grid-cols-2 gap-3">
                                                {['single_input', 'captcha_based', 'multi_input_form', 'otp_based'].map(mode => (
                                                    <button
                                                        key={mode}
                                                        type="button"
                                                        onClick={() => setNewSite({...newSite, workflow_type: mode})}
                                                        className={`py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                                                            newSite.workflow_type === mode 
                                                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                                                            : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/10'
                                                        }`}
                                                    >
                                                        {mode.replace('_', ' ')}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                <section className="space-y-6">
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="w-1 h-4 bg-amber-500 rounded-full"></div>
                                        <h4 className="text-sm font-black text-white uppercase tracking-widest">Client Variables</h4>
                                    </div>
                                    <div className="bg-white/5 p-6 rounded-2xl border border-white/5 space-y-4">
                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {['id', 'dob', 'phone', 'ci'].map(suggest => (
                                                <button 
                                                    key={suggest}
                                                    type="button" 
                                                    onClick={() => {
                                                        const current = newSite.required_fields.split(',').map(f => f.trim()).filter(f => f !== '');
                                                        if (!current.includes(suggest)) {
                                                            setNewSite({...newSite, required_fields: [...current, suggest].join(', ')});
                                                        }
                                                    }}
                                                    className="text-[9px] font-bold px-2 py-1 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20 transition-all border border-blue-500/20"
                                                >
                                                    + {suggest.toUpperCase()}
                                                </button>
                                            ))}
                                        </div>
                                        <label className="label-text">Required Data Keys</label>
                                        <textarea
                                            placeholder="id, dob, ci" className="input-field h-24 resize-none font-mono text-sm"
                                            value={newSite.required_fields} 
                                            onChange={(e) => setNewSite({...newSite, required_fields: e.target.value})}
                                            required
                                        />
                                        <p className="text-[10px] text-slate-500 flex gap-2">
                                            <Zap size={12} className="text-amber-500 shrink-0" />
                                            <span>The AI will ask for these values before running the engine.</span>
                                        </p>
                                    </div>
                                </section>
                            </div>

                            {/* Right Column: Mapping */}
                            <div className="space-y-10">
                                <section className="space-y-6">
                                    <div className="flex justify-between items-center mb-2">
                                        <div className="flex items-center gap-2">
                                            <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                                            <h4 className="text-sm font-black text-white uppercase tracking-widest">DOM Selector Mapping</h4>
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => handleAddField('custom')} 
                                            className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full hover:bg-blue-500/20 transition-all"
                                        >
                                            Add Custom Field
                                        </button>
                                    </div>

                                    <div className="bg-slate-900/50 p-6 rounded-3xl border border-white/5 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                        {/* Input Fields Group */}
                                        <div className="space-y-4">
                                            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest block mb-4 border-b border-white/5 pb-2">Input Elements (Form Data)</span>
                                            {Object.keys(newSite.xpath_config.fields).map(field => (
                                                <div key={field} className="relative group bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all">
                                                    <div className="flex justify-between items-center mb-2">
                                                        <label className="text-[10px] uppercase font-black text-blue-400 flex items-center gap-2">
                                                            <MousePointer2 size={12} />
                                                            {field} Input XPath
                                                        </label>
                                                        <button 
                                                            type="button"
                                                            onClick={() => {
                                                                const fields = { ...newSite.xpath_config.fields };
                                                                delete fields[field];
                                                                setNewSite({ ...newSite, xpath_config: { ...newSite.xpath_config, fields } });
                                                            }}
                                                            className="p-1 text-red-500/50 hover:text-red-500 transition-colors"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                    <input
                                                        type="text" placeholder={`//*[@id='${field}']`} className="w-full bg-transparent border-none text-white text-sm font-mono focus:ring-0 p-0"
                                                        value={newSite.xpath_config.fields[field]}
                                                        onChange={(e) => {
                                                            const fields = { ...newSite.xpath_config.fields, [field]: e.target.value };
                                                            setNewSite({ ...newSite, xpath_config: { ...newSite.xpath_config, fields } });
                                                        }}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                        
                                        {/* Core Interaction Elements */}
                                        <div className="space-y-4 pt-6">
                                            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest block mb-4 border-b border-white/5 pb-2">Execution Flow</span>
                                            
                                            <div className="bg-blue-500/5 p-4 rounded-2xl border border-blue-500/10">
                                                <label className="text-[10px] uppercase font-black text-blue-500 block mb-2">Submit Trigger XPath</label>
                                                <input
                                                    type="text" placeholder="//*[@type='submit']" className="w-full bg-transparent border-none text-white text-sm font-mono focus:ring-0 p-0"
                                                    value={newSite.xpath_config.buttons.submit}
                                                    onChange={(e) => setNewSite({
                                                        ...newSite, 
                                                        xpath_config: { ...newSite.xpath_config, buttons: { submit: e.target.value } }
                                                    })}
                                                />
                                            </div>

                                            <div className="bg-amber-500/5 p-4 rounded-2xl border border-amber-500/10">
                                                <label className="text-[10px] uppercase font-black text-amber-500 block mb-2">CAPTCHA Visual XPath</label>
                                                <input
                                                    type="text" placeholder="//*[@id='captcha_img']" className="w-full bg-transparent border-none text-white text-sm font-mono focus:ring-0 p-0"
                                                    value={newSite.xpath_config.captcha_image}
                                                    onChange={(e) => setNewSite({
                                                        ...newSite, 
                                                        xpath_config: { ...newSite.xpath_config, captcha_image: e.target.value }
                                                    })}
                                                />
                                            </div>

                                            <div className="bg-emerald-500/5 p-5 rounded-2xl border border-emerald-500/20 shadow-inner">
                                                <label className="text-[10px] uppercase font-black text-emerald-500 block mb-2 flex items-center gap-2">
                                                    <ClipboardCheck size={14} />
                                                    Final Result Extraction (The Answer)
                                                </label>
                                                <input
                                                    type="text" placeholder="//*[@id='status_text']" className="w-full bg-transparent border-none text-white text-lg font-mono focus:ring-0 p-0 text-emerald-400"
                                                    value={newSite.xpath_config.result_selector}
                                                    onChange={(e) => setNewSite({
                                                        ...newSite, 
                                                        xpath_config: { ...newSite.xpath_config, result_selector: e.target.value }
                                                    })}
                                                />
                                                <p className="text-[9px] text-emerald-500/50 mt-2 font-bold tracking-tighter">This element is searched ONLY AFTER clicking submit.</p>
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            </div>

                            {/* Sticky Footer */}
                            <div className="lg:col-span-2 pt-10 flex justify-end gap-6 border-t border-white/5 bg-white/[0.02] -m-8 mt-10 p-10 rounded-b-3xl">
                                <button 
                                    type="button" 
                                    onClick={closeModal} 
                                    className="px-8 py-3 text-slate-500 font-black uppercase tracking-widest text-xs hover:text-white transition-all"
                                >
                                    Cancel & Discard
                                </button>
                                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-black py-4 px-16 rounded-2xl shadow-2xl shadow-blue-600/30 active:scale-95 transition-all flex items-center gap-3">
                                    <Shield size={20} />
                                    {editingSite ? 'Save Changes' : 'Launch New Engine'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
                .label-text {
                    display: block;
                    font-size: 10px;
                    font-weight: 900;
                    color: #64748b;
                    text-transform: uppercase;
                    letter-spacing: 0.15em;
                    margin-bottom: 0.75rem;
                    margin-left: 0.25rem;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #1e293b;
                    border-radius: 10px;
                }
            `}</style>
        </div>
    );
};

export default WebsiteManagement;
