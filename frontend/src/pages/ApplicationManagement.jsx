import { useEffect, useState } from 'react';
import api from '../api';
import { Plus, Trash2, Edit3, User, Phone, Hash, Calendar, Save, X, Search, FileText } from 'lucide-react';

const ApplicationManagement = () => {
    const [applications, setApplications] = useState([]);
    const [websites, setWebsites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState({
        customer_name: '',
        phone: '',
        website_id: '',
        application_number: '',
        dob: '',
        remarks: ''
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [appRes, siteRes] = await Promise.all([
                api.get('/admin/applications'),
                api.get('/admin/websites')
            ]);
            setApplications(appRes.data || []);
            setWebsites(siteRes.data || []);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/admin/applications', formData);
            setShowModal(false);
            setFormData({ customer_name: '', phone: '', website_id: '', application_number: '', dob: '', remarks: '' });
            fetchData();
        } catch (err) {
            alert('Error adding application: ' + err.message);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this application?')) {
            try {
                await api.delete(`/admin/applications/${id}`);
                fetchData();
            } catch {
                alert('Error deleting application');
            }
        }
    };

    const filteredApps = applications.filter(app => 
        (app.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (app.application_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (app.phone || '').includes(searchTerm)
    );

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
                        <User className="text-blue-500" size={32} />
                        Applications
                    </h1>
                    <p className="text-slate-400 mt-1">Manage customer applications and status tracking</p>
                </div>
                <div className="flex gap-4">
                    <div className="relative group">
                        <Search className="absolute left-4 top-3 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search customer, ID, phone..."
                            className="input-field pl-12 w-64 md:w-80 h-11"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button onClick={() => setShowModal(true)} className="btn-primary px-6 h-11">
                        <Plus size={20} />
                        <span>Add Application</span>
                    </button>
                </div>
            </div>

            <div className="glass-panel overflow-hidden border-white/5">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-white/5 border-b border-white/10">
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Customer</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Phone</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Service</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">App Number</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {loading ? (
                            Array(5).fill(0).map((_, i) => (
                                <tr key={i} className="animate-pulse"><td colSpan="6" className="p-8 bg-white/5"></td></tr>
                            ))
                        ) : filteredApps.length > 0 ? (
                            filteredApps.map((app) => (
                                <tr key={app.id} className="hover:bg-white/5 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-white">{app.customer_name || 'Anonymous'}</div>
                                        <div className="text-[10px] text-slate-500 font-mono">DOB: {app.dob || 'N/A'}</div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-400 text-sm">{app.phone}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-2 py-1 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded border border-blue-500/20 uppercase tracking-tighter">
                                            {websites.find(w => w.id === app.website_id)?.name || 'General'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-slate-300 font-mono text-sm">{app.application_number}</td>
                                    <td className="px-6 py-4">
                                        <div className={`text-xs font-bold ${app.status?.toLowerCase().includes('success') ? 'text-emerald-500' : 'text-amber-500'}`}>
                                            {app.status}
                                        </div>
                                        <div className="text-[10px] text-slate-600">Last checked: {app.last_checked || 'Never'}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="p-2 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"><Edit3 size={16} /></button>
                                            <button onClick={() => handleDelete(app.id)} className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="6" className="py-20 text-center text-slate-500">No applications found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="glass-panel w-full max-w-2xl overflow-hidden animate-fade-in border-blue-500/30">
                        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <FileText className="text-blue-500" size={20} />
                                New Customer Application
                            </h2>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Customer Name</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-3.5 text-slate-500" size={16} />
                                        <input
                                            type="text" className="input-field pl-12" placeholder="John Doe"
                                            value={formData.customer_name} onChange={(e) => setFormData({...formData, customer_name: e.target.value})}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Phone Number</label>
                                    <div className="relative">
                                        <Phone className="absolute left-4 top-3.5 text-slate-500" size={16} />
                                        <input
                                            type="text" className="input-field pl-12" placeholder="9876543210"
                                            value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Service Type</label>
                                    <select 
                                        className="input-field bg-slate-900"
                                        value={formData.website_id} onChange={(e) => setFormData({...formData, website_id: e.target.value})}
                                        required
                                    >
                                        <option value="">Select a service</option>
                                        {websites.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Application Number</label>
                                    <div className="relative">
                                        <Hash className="absolute left-4 top-3.5 text-slate-500" size={16} />
                                        <input
                                            type="text" className="input-field pl-12" placeholder="ACK12345678"
                                            value={formData.application_number} onChange={(e) => setFormData({...formData, application_number: e.target.value})}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Date of Birth</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-4 top-3.5 text-slate-500" size={16} />
                                        <input
                                            type="text" className="input-field pl-12" placeholder="DD/MM/YYYY"
                                            value={formData.dob} onChange={(e) => setFormData({...formData, dob: e.target.value})}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Internal Remarks</label>
                                <textarea
                                    className="input-field h-24 resize-none" placeholder="Special instructions or notes..."
                                    value={formData.remarks} onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                                />
                            </div>
                            <div className="pt-6 border-t border-white/5 flex justify-end gap-4">
                                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 text-slate-400 font-bold uppercase tracking-widest text-[10px]">Cancel</button>
                                <button type="submit" className="btn-primary px-10 py-3.5">
                                    <Save size={18} />
                                    Save Application
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ApplicationManagement;
