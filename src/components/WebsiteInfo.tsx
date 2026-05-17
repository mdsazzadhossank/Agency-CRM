import React, { useState, useEffect } from 'react';
import { Globe, Plus, Search, Edit2, Trash2, Send, Copy, Link as LinkIcon, Settings, Phone, Calendar, Clock, Eye, EyeOff, FileText, AlertTriangle, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ClientProfile } from './AllClients';

interface WebsiteRecord {
  id: string;
  clientId?: string;
  clientName: string;
  whatsappNumber: string;
  provider: string;
  url: string;
  username: string;
  password: string;
  joinDate?: string;
  expiryDate?: string;
  notes?: string;
  createdAt: string;
}

export default function WebsiteInfo() {
  const [records, setRecords] = useState<WebsiteRecord[]>(() => {
    return JSON.parse(localStorage.getItem('websiteRecords') || '[]');
  });
  const [clients, setClients] = useState<ClientProfile[]>(() => {
    return JSON.parse(localStorage.getItem('allClientsProfiles') || '[]');
  });
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  const [formData, setFormData] = useState<Partial<WebsiteRecord>>({});
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  
  useEffect(() => {
    localStorage.setItem('websiteRecords', JSON.stringify(records));
  }, [records]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.clientName?.trim()) {
      showToast('ক্লায়েন্টের নাম আবশ্যক!', 'error');
      return;
    }
    if (!formData.url?.trim()) {
      showToast('ওয়েবসাইটের লিংক আবশ্যক!', 'error');
      return;
    }

    setIsSaving(true);

    try {
      // Simulate backend API delay
      await new Promise(resolve => setTimeout(resolve, 600));

      // Basic secure storage obfuscation
      const securePassword = formData.password ? btoa(formData.password) : '';

      const recordToSave = {
        ...formData,
        clientName: formData.clientName.trim(),
        url: formData.url.trim().toLowerCase(),
        password: securePassword,
        // Ensure undefined fields are empty strings for consistency
        whatsappNumber: formData.whatsappNumber || '',
        provider: formData.provider || '',
        username: formData.username || '',
        joinDate: formData.joinDate || '',
        expiryDate: formData.expiryDate || '',
        notes: formData.notes || ''
      };

      if (formData.id) {
        setRecords(records.map(r => r.id === formData.id ? { ...r, ...recordToSave } as WebsiteRecord : r));
        showToast('ওয়েবসাইট ইনফো সফলভাবে আপডেট হয়েছে!', 'success');
      } else {
        const isDuplicate = records.some(r => r.url === recordToSave.url);
        if (isDuplicate) {
          showToast('এই ওয়েবসাইটের ইনফো আগে থেকেই আছে!', 'error');
          setIsSaving(false);
          return;
        }

        setRecords([{ 
          ...recordToSave, 
          id: Date.now().toString(),
          createdAt: new Date().toISOString()
        } as WebsiteRecord, ...records]);
        showToast('নতুন ওয়েবসাইট ইনফো সফলভাবে যুক্ত হয়েছে!', 'success');
      }
      
      setIsModalOpen(false);
      setFormData({});
    } catch (error) {
      console.error("Save error:", error);
      showToast('তথ্য সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (record: WebsiteRecord) => {
    let decodedPassword = '';
    try {
      decodedPassword = record.password ? atob(record.password) : '';
    } catch {
      decodedPassword = record.password || ''; // fallback for old unencoded data
    }

    setFormData({ ...record, password: decodedPassword });
    setShowFormPassword(false);
    setIsModalOpen(true);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getDaysUntilExpiry = (expiryDate?: string) => {
    if (!expiryDate) return null;
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleDelete = (id: string) => {
    if (window.confirm('আপনি কি নিশ্চিত যে এই রেকর্ডটি ডিলিট করতে চান?')) {
      setRecords(records.filter(r => r.id !== id));
    }
  };

  const handleClientSelect = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setFormData({
        ...formData,
        clientId: client.id,
        clientName: client.businessName,
        whatsappNumber: client.whatsappNumber || '',
        url: client.websiteUrl || '' // from recent updates
      });
    }
  };

  const filteredRecords = records.filter(r => {
    const s = search.toLowerCase();
    return (r.clientName?.toLowerCase().includes(s) || false) || 
           (r.url?.toLowerCase().includes(s) || false) ||
           (r.whatsappNumber?.toLowerCase().includes(s) || false) ||
           (r.provider?.toLowerCase().includes(s) || false) ||
           (r.notes?.toLowerCase().includes(s) || false);
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-100 p-3 rounded-xl">
            <Globe className="text-indigo-600" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">ওয়েবসাইট ইনফো</h1>
            <p className="text-sm text-gray-500">ক্লায়েন্টদের ওয়েবসাইটের ডিটেইলস সংরক্ষণ করুন</p>
          </div>
        </div>
        <button 
          onClick={() => { setFormData({}); setShowFormPassword(false); setIsModalOpen(true); }}
          className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 hover:bg-indigo-700 transition shadow-md font-medium"
        >
          <Plus size={20} /> নতুন ইনফো যুক্ত করুন
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="ওয়েবসাইটের নাম, ক্লায়েন্টের নাম, হোস্টিং বা নোটস খুঁজুন..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition outline-none font-medium"
            />
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecords.map(record => {
            const daysUntilExpiry = getDaysUntilExpiry(record.expiryDate);
            const isExpiringSoon = daysUntilExpiry !== null && daysUntilExpiry <= 30 && daysUntilExpiry >= 0;
            const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0;

            return (
              <div key={record.id} className={`bg-white border rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 group ${isExpiringSoon ? 'border-amber-400 shadow-amber-100' : isExpired ? 'border-red-400 shadow-red-100' : ''}`}>
                <div className={`p-5 border-b flex justify-between items-start ${isExpiringSoon ? 'bg-amber-50/50' : isExpired ? 'bg-red-50/50' : 'bg-gray-50/50'}`}>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                      {record.clientName}
                    </h3>
                    <a href={record.url.startsWith('http') ? record.url : `https://${record.url}`} target="_blank" rel="noreferrer" className="text-sm text-indigo-600 hover:underline flex items-center gap-1 mt-1 font-medium">
                      <LinkIcon size={14} />
                      {record.url}
                    </a>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleEdit(record)} className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(record.id)} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                
                <div className="p-5 space-y-4">
                  {(isExpiringSoon || isExpired) && (
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold border ${isExpired ? 'bg-red-50 text-red-700 border-red-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                      <AlertTriangle size={16} />
                      {isExpired ? 'Expired!' : `Expiring in ${daysUntilExpiry} days`} {record.expiryDate && `(${new Date(record.expiryDate).toLocaleDateString('en-GB')})`}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                      <Settings size={16} />
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-xs text-gray-500 mb-0.5">হোস্টিং প্যানেল</p>
                      <p className="text-sm font-medium text-gray-900 truncate">{record.provider || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                      <Globe size={16} />
                    </div>
                    <div className="overflow-hidden w-full flex justify-between items-center group/item">
                      <div>
                        <p className="text-xs text-gray-500 mb-0.5">ইউজারনেম / ইমেইল</p>
                        <p className="text-sm font-medium text-gray-900 truncate">{record.username || 'N/A'}</p>
                      </div>
                      <button 
                        onClick={() => { navigator.clipboard.writeText(record.username); alert('ইউজারনেম কপি করা হয়েছে!'); }}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 opacity-0 group-hover/item:opacity-100 transition"
                        title="Copy Username"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 shrink-0">
                      <Globe size={16} />
                    </div>
                    <div className="overflow-hidden w-full flex justify-between items-center group/item">
                      <div>
                        <p className="text-xs text-gray-500 mb-0.5">পাসওয়ার্ড</p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900 truncate select-all">
                            {visiblePasswords.has(record.id) ? (
                              (() => {
                                try { return record.password ? atob(record.password) : 'N/A'; }
                                catch { return record.password || 'N/A'; }
                              })()
                            ) : '••••••••'}
                          </p>
                          <button onClick={() => togglePasswordVisibility(record.id)} className="text-gray-400 hover:text-indigo-600">
                            {visiblePasswords.has(record.id) ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                      </div>
                      <button 
                        onClick={() => { navigator.clipboard.writeText(record.password); alert('পাসওয়ার্ড কপি করা হয়েছে!'); }}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 opacity-0 group-hover/item:opacity-100 transition"
                        title="Copy Password"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-2 pt-3 border-t border-gray-100">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-0.5"><Calendar size={10} /> Join Date</p>
                      <p className="text-xs font-bold text-gray-700">{record.joinDate ? new Date(record.joinDate).toLocaleDateString('en-GB') : 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-0.5"><Clock size={10} /> Expiry Date</p>
                      <p className="text-xs font-bold text-gray-700">{record.expiryDate ? new Date(record.expiryDate).toLocaleDateString('en-GB') : 'N/A'}</p>
                    </div>
                  </div>

                  {record.notes && (
                    <div className="mt-2 pt-3 border-t border-gray-100">
                      <p className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1 mb-1.5"><FileText size={10} /> Notes</p>
                      <p className="text-xs text-gray-600 font-medium leading-relaxed whitespace-pre-wrap line-clamp-3">{record.notes}</p>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-gray-50 border-t flex flex-wrap justify-end gap-2">
                  <button 
                    onClick={() => handleEdit(record)}
                    className="px-3 py-1.5 text-xs bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition font-bold flex items-center gap-1.5"
                  >
                    <Eye size={14} /> View Details
                  </button>
                  <button 
                    onClick={() => {
                      const text = `Hello ${record.clientName},\n\nHere are your website details:\nURL: ${record.url}\nHosting: ${record.provider}\nUsername: ${record.username}\nPassword: ${record.password}\n\nPlease keep this information secure.\nThank you!`;
                      navigator.clipboard.writeText(text);
                      alert('মেসেজ কপি করা হয়েছে!');
                    }}
                    className="px-3 py-1.5 text-xs bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition font-bold flex items-center gap-1.5"
                  >
                    <Copy size={14} /> কপি মেসেজ
                  </button>
                  {record.whatsappNumber && (
                    <a 
                      href={`https://wa.me/${record.whatsappNumber}?text=${encodeURIComponent(`Hello ${record.clientName},\n\nHere are your website details:\nURL: ${record.url}\nHosting: ${record.provider}\nUsername: ${record.username}\nPassword: ${record.password}\n\nPlease keep this information secure.\nThank you!`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-bold flex items-center gap-1.5"
                    >
                      <Send size={14} /> WhatsApp
                    </a>
                  )}
                </div>
              </div>
            );
          })}

          {filteredRecords.length === 0 && (
            <div className="col-span-full py-16 text-center text-gray-500">
              <Globe className="mx-auto h-12 w-12 text-gray-300 mb-4" />
              <p className="text-lg font-medium">কোনো ওয়েবসাইট ইনফো পাওয়া যায়নি</p>
              <p className="text-sm">নতুন ইনফো যুক্ত করতে উপরের বাটনে ক্লিক করুন।</p>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center pt-20 z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b shrink-0 bg-gray-50/80">
              <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
                <Globe size={24} className="text-indigo-600" />
                {formData.id ? 'ইনফো এডিট করুন' : 'নতুন ওয়েবসাইট ইনফো'}
              </h2>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">পূর্বের ক্লায়েন্ট নির্বাচন করুন (ঐচ্ছিক)</label>
                <select 
                  className="w-full border-gray-300 rounded-lg p-2.5 border bg-white focus:ring-2 focus:ring-indigo-100 outline-none"
                  onChange={e => handleClientSelect(e.target.value)}
                  value={formData.clientId || ''}
                >
                  <option value="">-- নতুন ক্লায়েন্ট --</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.businessName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ক্লায়েন্টের নাম <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required
                  value={formData.clientName || ''} 
                  onChange={e => setFormData({...formData, clientName: e.target.value})} 
                  className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none" 
                  placeholder="ক্লায়েন্ট/প্রতিষ্ঠানের নাম"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">হোয়াটসঅ্যাপ নাম্বার</label>
                <input 
                  type="text" 
                  value={formData.whatsappNumber || ''} 
                  onChange={e => setFormData({...formData, whatsappNumber: e.target.value})} 
                  className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none" 
                  placeholder="e.g. +8801XXXXXXXXX"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ওয়েবসাইটের নাম / লিংক <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required
                  value={formData.url || ''} 
                  onChange={e => setFormData({...formData, url: e.target.value})} 
                  className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none" 
                  placeholder="www.example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">হোস্টিং প্যানেল (Hosting Panel)</label>
                <input 
                  type="text" 
                  value={formData.provider || ''} 
                  onChange={e => setFormData({...formData, provider: e.target.value})} 
                  className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none" 
                  placeholder="e.g. Hostinger, Namecheap, GoDaddy"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Join Date</label>
                  <input 
                    type="date" 
                    value={formData.joinDate || ''} 
                    onChange={e => setFormData({...formData, joinDate: e.target.value})} 
                    className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none text-gray-700" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                  <input 
                    type="date" 
                    value={formData.expiryDate || ''} 
                    onChange={e => setFormData({...formData, expiryDate: e.target.value})} 
                    className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none text-gray-700" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ইউজারনেম / ইমেইল</label>
                  <input 
                    type="text" 
                    value={formData.username || ''} 
                    onChange={e => setFormData({...formData, username: e.target.value})} 
                    className="w-full border-gray-300 rounded-lg p-2.5 border focus:ring-2 focus:ring-indigo-100 outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">পাসওয়ার্ড</label>
                  <div className="relative">
                    <input 
                      type={showFormPassword ? "text" : "password"} 
                      value={formData.password || ''} 
                      onChange={e => setFormData({...formData, password: e.target.value})} 
                      className="w-full border-gray-300 rounded-lg p-2.5 pr-10 border focus:ring-2 focus:ring-indigo-100 outline-none" 
                    />
                    <button 
                      type="button"
                      onClick={() => setShowFormPassword(!showFormPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600"
                    >
                      {showFormPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes / Features Description</label>
                <textarea 
                  rows={4}
                  value={formData.notes || ''} 
                  onChange={e => setFormData({...formData, notes: e.target.value})} 
                  className="w-full border-gray-300 rounded-lg p-3 border focus:ring-2 focus:ring-indigo-100 outline-none resize-none custom-scrollbar" 
                  placeholder="- E-commerce Website&#10;- Facebook Pixel Setup&#10;- WhatsApp Integration"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-6 border-t font-sans">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-6 py-2.5 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 font-bold transition"
                >
                  বাতিল
                </button>
                <button 
                  type="submit" 
                  disabled={isSaving}
                  className={`px-6 py-2.5 text-white rounded-xl font-bold shadow-md transition flex items-center justify-center min-w-[120px] ${
                    isSaving ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {isSaving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : formData.id ? 'আপডেট করুন' : 'সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 px-6 py-3 rounded-xl shadow-2xl z-[60] flex items-center gap-3 text-white font-medium transform transition-all duration-300 translate-y-0 ${
          toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
          {toast.message}
        </div>
      )}
    </div>
  );
}
