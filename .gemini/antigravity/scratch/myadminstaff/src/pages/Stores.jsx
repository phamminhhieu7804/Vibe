import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Store, Plus, Key, Calendar, ExternalLink, Activity, X, ShieldAlert, ShieldCheck, History } from 'lucide-react';
import { format, addDays, differenceInDays } from 'date-fns';
import { useUI } from '../contexts/UIContext';

export default function Stores() {
  const [stores, setStores] = useState([]);
  const [packages, setPackages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast, showConfirm, showPrompt } = useUI();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [formData, setFormData] = useState({ username: '', password: '', trialDays: 7 });
  const [editingId, setEditingId] = useState(null);

  const [renewModal, setRenewModal] = useState({ show: false, storeId: null, currentExpiry: '' });
  const [historyModal, setHistoryModal] = useState({ show: false, data: [], storeUsername: '' });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const pSnap = await getDocs(collection(db, 'subscription_packages'));
      setPackages(pSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const sSnap = await getDocs(collection(db, 'stores'));
      setStores(sSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch(e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'add') {
        const expiresAt = addDays(new Date(), Number(formData.trialDays)).toISOString();
        await addDoc(collection(db, 'stores'), {
          username: formData.username,
          password: formData.password,
          expiresAt: expiresAt,
          createdAt: new Date().toISOString()
        });
      } else {
        await updateDoc(doc(db, 'stores', editingId), {
          username: formData.username,
          password: formData.password
        });
      }
      setIsModalOpen(false);
      fetchData();
    } catch(e) { showToast('Lỗi!', 'error'); }
  };

  const handleRenew = async (pkgId) => {
    try {
      const pkg = packages.find(p => p.id === pkgId);
      if (!pkg) return;
      
      let baseDate = new Date();
      const currExp = new Date(renewModal.currentExpiry);
      if (currExp > baseDate) baseDate = currExp; // if not expired, add to current expiry
      
      const newExpiry = addDays(baseDate, pkg.durationDays).toISOString();
      await updateDoc(doc(db, 'stores', renewModal.storeId), { expiresAt: newExpiry });
      
      const storeName = stores.find(s => s.id === renewModal.storeId)?.username || '';
      await addDoc(collection(db, 'subscription_history'), {
        storeId: renewModal.storeId,
        storeUsername: storeName,
        packageName: pkg.name,
        durationDays: pkg.durationDays,
        price: pkg.price,
        createdAt: new Date().toISOString()
      });

      setRenewModal({ show: false, storeId: null, currentExpiry: '' });
      fetchData();
      showToast('Đã gia hạn thành công!', 'success');
    } catch(e) { showToast('Lỗi gia hạn!', 'error'); }
  };

  const handleToggleBan = async (store) => {
    try {
      const newBannedState = !store.isBanned;
      if (newBannedState) {
        showPrompt(
          'Khóa Tài Khoản',
          `Nhập lý do KHÓA tài khoản ${store.username}:`,
          'Lý do khóa...',
          async (reason) => {
            await updateDoc(doc(db, 'stores', store.id), { 
              isBanned: newBannedState,
              banReason: reason
            });
            fetchData();
            showToast('Đã khóa tài khoản', 'success');
          }
        );
      } else {
        await updateDoc(doc(db, 'stores', store.id), { 
          isBanned: newBannedState,
          banReason: ''
        });
        fetchData();
        showToast('Đã mở khóa tài khoản', 'success');
      }
    } catch(e) { showToast('Lỗi thao tác!', 'error'); }
  };

  const handleViewHistory = async (store) => {
    try {
      const q = query(collection(db, 'subscription_history'), where('storeId', '==', store.id));
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      setHistoryModal({ show: true, data, storeUsername: store.username });
    } catch(e) { showToast('Lỗi tải lịch sử!', 'error'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Quản lý Tài khoản</h2>
          <p className="text-gray-500 mt-1">Danh sách tài khoản quản lý đang sử dụng phần mềm.</p>
        </div>
        <button 
          onClick={() => { setModalMode('add'); setFormData({username:'', password:'', trialDays: 7}); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2"
        >
          <Plus className="w-5 h-5"/> Tạo Tài Khoản Mới
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tài khoản</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Hạn dùng</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {stores.map(store => {
              const expDate = new Date(store.expiresAt);
              const isExpired = expDate < new Date();
              const daysLeft = Math.max(0, differenceInDays(expDate, new Date()));
              
              return (
                <tr key={store.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <Key className="w-4 h-4 text-blue-500" /> {store.username}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-gray-900 font-medium">
                      <Calendar className="w-4 h-4 text-gray-400" /> {format(expDate, 'dd/MM/yyyy')}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                     {store.isBanned ? (
                       <span className="px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full border border-red-200">ĐÃ BỊ KHÓA</span>
                     ) : isExpired ? (
                       <span className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-bold rounded-full">Hết hạn</span>
                     ) : (
                       <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Còn {daysLeft} ngày</span>
                     )}
                  </td>
                  <td className="px-6 py-4 text-right flex justify-end gap-2">
                    <button 
                      onClick={() => handleToggleBan(store)}
                      title={store.isBanned ? "Mở Khóa Tài Khoản" : "Khóa Tài Khoản"}
                      className={`font-medium p-1.5 rounded-lg text-sm border ${store.isBanned ? 'text-green-600 bg-green-50 border-green-200 hover:bg-green-100' : 'text-red-600 bg-red-50 border-red-200 hover:bg-red-100'}`}
                    >
                      {store.isBanned ? <ShieldCheck className="w-4 h-4"/> : <ShieldAlert className="w-4 h-4"/>}
                    </button>
                    <button 
                      onClick={() => handleViewHistory(store)}
                      title="Lịch sử thuê key"
                      className="text-purple-600 bg-purple-50 border border-purple-200 hover:bg-purple-100 font-medium p-1.5 rounded-lg text-sm"
                    >
                      <History className="w-4 h-4"/>
                    </button>
                    <button 
                      onClick={() => setRenewModal({ show: true, storeId: store.id, currentExpiry: store.expiresAt })}
                      className="text-white bg-emerald-500 hover:bg-emerald-600 font-medium px-3 py-1.5 rounded-lg text-sm"
                    >
                      Gia hạn
                    </button>
                    <button 
                      onClick={() => { setModalMode('edit'); setEditingId(store.id); setFormData(store); setIsModalOpen(true); }}
                      className="text-blue-600 hover:text-blue-800 font-medium px-3 py-1.5 rounded-lg text-sm bg-blue-50"
                    >
                      Sửa
                    </button>
                  </td>
                </tr>
              )
            })}
            {stores.length === 0 && !isLoading && (
              <tr><td colSpan={4} className="text-center py-12 text-gray-500">Chưa có tài khoản nào.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Renew Modal */}
      {renewModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Gia Hạn Phần Mềm</h3>
                <button onClick={() => setRenewModal({show:false})}><X className="w-6 h-6 text-gray-400"/></button>
             </div>
             <div className="grid grid-cols-1 gap-4">
               {packages.length === 0 && <p className="text-gray-500 text-sm">Vui lòng tạo Gói Cước trước.</p>}
               {packages.map(pkg => (
                 <button 
                   key={pkg.id} 
                   onClick={() => handleRenew(pkg.id)}
                   className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 text-left transition-all"
                 >
                   <div>
                     <p className="font-bold text-gray-900">{pkg.name}</p>
                     <p className="text-sm text-gray-500">+{pkg.durationDays} ngày</p>
                   </div>
                   <div className="font-black text-blue-600">
                     {new Intl.NumberFormat('vi-VN').format(pkg.price)}đ
                   </div>
                 </button>
               ))}
             </div>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{modalMode === 'add' ? 'Thêm Tài Khoản' : 'Sửa Thông Tin'}</h3>
                <button onClick={() => setIsModalOpen(false)}><X className="w-6 h-6 text-gray-400"/></button>
             </div>
             <form onSubmit={handleSubmit} className="space-y-4">
                <div><label className="block text-sm font-medium mb-1">Tên Đăng Nhập (Admin App)</label><input required className="w-full border rounded-lg p-2" value={formData.username} onChange={e=>setFormData({...formData, username: e.target.value})} /></div>
                <div><label className="block text-sm font-medium mb-1">Mật khẩu (Admin App)</label><input required className="w-full border rounded-lg p-2" value={formData.password} onChange={e=>setFormData({...formData, password: e.target.value})} /></div>
                {modalMode === 'add' && (
                  <div><label className="block text-sm font-medium mb-1">Số ngày dùng thử ban đầu</label><input type="number" required className="w-full border rounded-lg p-2" value={formData.trialDays} onChange={e=>setFormData({...formData, trialDays: e.target.value})} /></div>
                )}
                <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg mt-4">Lưu</button>
             </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[80vh] flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold">Lịch sử gia hạn</h3>
                  <p className="text-sm text-gray-500">Tài khoản: <b>{historyModal.storeUsername}</b></p>
                </div>
                <button onClick={() => setHistoryModal({show:false})}><X className="w-6 h-6 text-gray-400"/></button>
             </div>
             <div className="overflow-y-auto pr-2 space-y-3">
                {historyModal.data.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Chưa có lịch sử gia hạn nào.</p>
                ) : (
                  historyModal.data.map(item => (
                    <div key={item.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50 flex justify-between items-center">
                       <div>
                         <p className="font-bold text-gray-900">{item.packageName} <span className="text-emerald-600 text-sm">+{item.durationDays} ngày</span></p>
                         <p className="text-xs text-gray-500 mt-1">{format(new Date(item.createdAt), 'HH:mm - dd/MM/yyyy')}</p>
                       </div>
                       <div className="font-bold text-blue-600">
                         {new Intl.NumberFormat('vi-VN').format(item.price)}đ
                       </div>
                    </div>
                  ))
                )}
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
