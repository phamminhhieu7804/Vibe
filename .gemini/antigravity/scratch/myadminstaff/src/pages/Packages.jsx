import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { PackageOpen, Plus, Trash2, Edit2, X, KeySquare, Copy, CheckCircle2 } from 'lucide-react';
import { useUI } from '../contexts/UIContext';

export default function Packages() {
  const [packages, setPackages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast, showConfirm } = useUI();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ type: 'Thường', durationMonths: 1, price: '', discount: 0 });
  const [editingId, setEditingId] = useState(null);

  const [keys, setKeys] = useState([]);
  const [copiedKey, setCopiedKey] = useState(null);
  const generatingRef = useRef(new Set());

  useEffect(() => {
    const unsubPackages = onSnapshot(collection(db, 'subscription_packages'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      list.sort((a, b) => {
        const valA = a.durationUnit === 'days' ? a.durationValue * 24 * 60 : a.durationUnit === 'hours' ? a.durationValue * 60 : a.durationValue;
        const valB = b.durationUnit === 'days' ? b.durationValue * 24 * 60 : b.durationUnit === 'hours' ? b.durationValue * 60 : b.durationValue;
        return (valA || a.durationDays * 24 * 60) - (valB || b.durationDays * 24 * 60);
      });
      setPackages(list);
    });

    const q = query(collection(db, 'subscription_keys'), orderBy('createdAt', 'desc'));
    const unsubKeys = onSnapshot(q, (snap) => {
      setKeys(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setIsLoading(false);
    });

    return () => {
      unsubPackages();
      unsubKeys();
    };
  }, []);

  // Tự động tạo mã nếu gói chưa có mã nào "Chưa dùng"
  useEffect(() => {
    if (isLoading || packages.length === 0) return;

    packages.forEach(async (pkg) => {
      const hasUnused = keys.some(k => k.packageId === pkg.id && !k.isUsed);
      if (!hasUnused && !generatingRef.current.has(pkg.id)) {
        generatingRef.current.add(pkg.id); // Tránh tạo trùng lặp
        
        try {
          const randomStr = Math.random().toString(36).substring(2, 10).toUpperCase();
          const dVal = pkg.durationValue || pkg.durationDays;
          const dUnit = pkg.durationUnit || 'days';
          const unitChar = dUnit === 'days' ? 'D' : dUnit === 'hours' ? 'H' : 'M';
          const prefix = pkg.type === 'Pro' ? 'PRO' : 'STD';
          const newKey = `${prefix}-${dVal}${unitChar}-${randomStr}`;
          
          const keyData = {
            key: newKey,
            packageId: pkg.id,
            packageName: pkg.name,
            type: pkg.type || 'Thường',
            price: pkg.price || 0,
            discount: pkg.discount || 0,
            durationValue: dVal,
            durationUnit: dUnit,
            isUsed: false,
            usedByStoreId: null,
            usedAt: null,
            createdAt: new Date().toISOString()
          };
          
          await addDoc(collection(db, 'subscription_keys'), keyData);
        } catch(e) {
          console.error("Lỗi tạo key tự động", e);
        } finally {
          // Xóa khỏi set sau khi đã tạo xong
          setTimeout(() => { generatingRef.current.delete(pkg.id); }, 2000);
        }
      }
    });
  }, [packages, keys, isLoading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        name: `${formData.type} - ${formData.durationMonths} tháng`,
        type: formData.type,
        durationMonths: Number(formData.durationMonths),
        durationValue: Number(formData.durationMonths) * 30,
        durationUnit: 'days',
        price: Number(formData.price),
        discount: Number(formData.discount) || 0
      };
      if (editingId) {
        await updateDoc(doc(db, 'subscription_packages', editingId), data);
      } else {
        await addDoc(collection(db, 'subscription_packages'), data);
      }
      setIsModalOpen(false);
    } catch(e) { console.error(e); showToast("Lỗi lưu gói cước", "error"); }
  };

  const handleDelete = async (id) => {
    if(await showConfirm('Xóa gói cước này? Các mã key đã tạo sẽ không bị ảnh hưởng.')) {
      await deleteDoc(doc(db, 'subscription_packages', id));
      showToast('Đã xóa gói cước', 'success');
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Quản lý Gói Cước</h2>
          <p className="text-gray-500 mt-1">Tạo gói cước và cung cấp mã (Key) có sẵn cho khách hàng.</p>
        </div>
        <button 
          onClick={() => { setFormData({type: 'Thường', durationMonths: 1, price: '', discount: 0}); setEditingId(null); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2"
        >
          <Plus className="w-5 h-5"/> Thêm Gói Mới
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {isLoading ? <p>Đang tải...</p> : packages.map(pkg => {
          const unusedKey = keys.find(k => k.packageId === pkg.id && !k.isUsed);
          
          return (
            <div key={pkg.id} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 flex gap-2">
                  <button onClick={() => { setFormData({type: pkg.type || 'Thường', durationMonths: pkg.durationMonths || 1, price: pkg.price || '', discount: pkg.discount || 0}); setEditingId(pkg.id); setIsModalOpen(true); }} className="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><Edit2 className="w-4 h-4"/></button>
                  <button onClick={() => handleDelete(pkg.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded"><Trash2 className="w-4 h-4"/></button>
               </div>
               <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
                  <PackageOpen className="w-6 h-6 text-blue-600"/>
               </div>
               <h3 className="font-bold text-xl text-gray-900 mb-1">{pkg.name}</h3>
               <div className="flex items-center gap-2 mb-4">
                  <span className={`px-2 py-1 text-xs font-bold rounded-md ${pkg.type === 'Pro' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>{pkg.type || 'Thường'}</span>
                  <span className="text-sm font-medium text-gray-600">{pkg.durationMonths ? `${pkg.durationMonths} tháng` : `${pkg.durationValue} ${pkg.durationUnit}`}</span>
               </div>
               
               <div className="mb-4">
                  {pkg.discount > 0 ? (
                    <div className="flex flex-col">
                      <span className="text-sm text-gray-400 line-through">{new Intl.NumberFormat('vi-VN').format(pkg.price)} VNĐ</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-2xl font-black text-blue-600">
                          {new Intl.NumberFormat('vi-VN').format(pkg.price - (pkg.price * pkg.discount / 100))} <span className="text-sm font-medium text-gray-400">VNĐ</span>
                        </span>
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">-{pkg.discount}%</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-2xl font-black text-blue-600">
                      {new Intl.NumberFormat('vi-VN').format(pkg.price)} <span className="text-sm font-medium text-gray-400">VNĐ</span>
                    </div>
                  )}
               </div>
               
               <div className="mt-auto pt-4 border-t border-gray-100">
                 <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Mã Key Có Sẵn (Chưa Dùng)</p>
                 {unusedKey ? (
                   <div className="flex items-center justify-between bg-blue-50 rounded-lg p-3 border border-blue-100">
                      <span className="font-mono font-bold text-blue-700 text-sm tracking-wide">{unusedKey.key}</span>
                      <button 
                        onClick={() => handleCopy(unusedKey.key)}
                        className="text-blue-600 hover:bg-blue-200 p-1.5 rounded-md transition-colors"
                        title="Copy Key"
                      >
                        {copiedKey === unusedKey.key ? <CheckCircle2 className="w-5 h-5 text-green-600"/> : <Copy className="w-5 h-5"/>}
                      </button>
                   </div>
                 ) : (
                   <div className="flex items-center justify-center bg-gray-50 rounded-lg p-3 border border-gray-100">
                      <span className="text-sm text-gray-500 italic">Đang tạo mã...</span>
                   </div>
                 )}
               </div>
            </div>
          )
        })}
        {!isLoading && packages.length === 0 && <p className="text-gray-500 col-span-3 text-center py-12">Chưa có gói cước nào được tạo.</p>}
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Lịch sử Mã Kích Hoạt (Keys)</h3>
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã Key</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Gói cước</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày tạo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {keys.map(k => (
                <tr key={k.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-mono text-sm font-bold text-blue-600">
                    <div className="flex items-center gap-2">
                       {k.key}
                       {!k.isUsed && (
                          <button onClick={() => handleCopy(k.key)} className="text-gray-400 hover:text-blue-600">
                            {copiedKey === k.key ? <CheckCircle2 className="w-4 h-4 text-green-500"/> : <Copy className="w-4 h-4"/>}
                          </button>
                       )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                     {k.packageName} <span className="text-gray-500">
                     ({k.durationValue || k.durationDays} {(k.durationUnit || 'days') === 'days' ? 'ngày' : k.durationUnit === 'hours' ? 'giờ' : 'phút'})
                     </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(k.createdAt).toLocaleString('vi-VN')}</td>
                  <td className="px-6 py-4">
                    {k.isUsed ? (
                      <div>
                        <span className="px-2.5 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-full">Đã dùng</span>
                        <div className="text-xs text-gray-400 mt-1">Lúc: {new Date(k.usedAt).toLocaleString('vi-VN')}</div>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Chưa dùng</span>
                    )}
                  </td>
                </tr>
              ))}
              {keys.length === 0 && !isLoading && (
                <tr><td colSpan={4} className="text-center py-8 text-gray-500">Chưa có mã key nào được tạo.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
             <div className="flex justify-between items-center p-6 border-b">
                <h3 className="text-xl font-bold">{editingId ? 'Sửa Gói Cước' : 'Thêm Gói Cước'}</h3>
                <button onClick={() => setIsModalOpen(false)}><X className="w-6 h-6 text-gray-400"/></button>
             </div>
             <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Loại Key</label>
                  <select required className="w-full border rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white" value={formData.type} onChange={e=>setFormData({...formData, type: e.target.value})}>
                     <option value="Thường">Thường</option>
                     <option value="Pro">Pro</option>
                  </select>
                </div>
                 <div>
                  <label className="block text-sm font-medium mb-1">Thời lượng (tháng)</label>
                  <input 
                    type="number" 
                    min="1" 
                    required 
                    className="w-full border rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white" 
                    value={formData.durationMonths} 
                    onChange={e=>setFormData({...formData, durationMonths: Number(e.target.value)})}
                    placeholder="Nhập số tháng..."
                  />
                 </div>
                 <div>
                  <label className="block text-sm font-medium mb-1">Giá tiền gốc (VNĐ)</label>
                  <input type="number" required className="w-full border rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500" value={formData.price} onChange={e=>setFormData({...formData, price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Giảm giá (%)</label>
                  <input type="number" min="0" max="100" className="w-full border rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500" value={formData.discount} onChange={e=>setFormData({...formData, discount: e.target.value})} />
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg mt-6 shadow-sm">Lưu</button>
             </form>
          </div>
        </div>
      )}
    </div>
  );
}
