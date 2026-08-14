import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Settings as SettingsIcon, Phone, Mail, MessageCircle, Save } from 'lucide-react';
import { useUI } from '../contexts/UIContext';

export default function Settings() {
  const [formData, setFormData] = useState({ phone: '', email: '', zalo: '', facebook: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useUI();

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'contact_info');
        const snap = await getDoc(docRef);
        if (snap.exists()) setFormData(snap.data());
      } catch(e) { console.error(e); }
      finally { setIsLoading(false); }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'system_settings', 'contact_info'), formData);
      showToast('Đã lưu thông tin liên hệ thành công!', 'success');
    } catch(e) { showToast('Lỗi khi lưu', 'error'); }
    finally { setIsSaving(false); }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-blue-600" /> Cấu Hình Hệ Thống
        </h2>
        <p className="text-gray-500 mt-1">Thiết lập thông tin liên hệ hiển thị cho khách hàng (Admin App).</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <Phone className="w-4 h-4 text-gray-500" /> Số điện thoại Hotline
              </label>
              <input type="text" className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.phone} onChange={e=>setFormData({...formData, phone: e.target.value})} placeholder="VD: 1900 1234" />
            </div>
            
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <Mail className="w-4 h-4 text-gray-500" /> Email hỗ trợ
              </label>
              <input type="email" className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.email} onChange={e=>setFormData({...formData, email: e.target.value})} placeholder="VD: hotro@myadminstaff.com" />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <MessageCircle className="w-4 h-4 text-gray-500" /> Link Zalo / Fanpage
              </label>
              <input type="text" className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.zalo} onChange={e=>setFormData({...formData, zalo: e.target.value})} placeholder="VD: https://zalo.me/..." />
            </div>

            <button type="submit" disabled={isSaving || isLoading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl flex justify-center items-center gap-2 transition-colors disabled:opacity-50">
              <Save className="w-5 h-5" /> {isSaving ? 'Đang lưu...' : 'Lưu Cấu Hình'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
