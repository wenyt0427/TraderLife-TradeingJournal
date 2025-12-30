import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  addDoc,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { auth, db } from '../firebase';
import { 
  Users, 
  Ticket, 
  Trash2, 
  Plus,
  Search,
  ArrowLeft,
  Infinity,
  Clock,
  RefreshCw,
  UserX,
  ShieldCheck,
  AlertCircle,
  X,
  Check,
  Calendar,
  Shield
} from 'lucide-react';
import { UserProfile, DiscountCode, AccountStatus, UserRole } from '../types';

interface AdminPanelViewProps {
  onBack?: () => void;
  currentUserRole?: UserRole;
}

const AdminPanelView: React.FC<AdminPanelViewProps> = ({ onBack, currentUserRole }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [activeTab, setActiveTab] = useState<'USERS' | 'CODES'>('USERS');
  const [userSearch, setUserSearch] = useState('');
  
  const [newCode, setNewCode] = useState('');
  const [newCodeType, setNewCodeType] = useState<'AUTH' | 'ADMIN'>('AUTH');
  const [isInfinite, setIsInfinite] = useState(false);
  const [customDays, setCustomDays] = useState('30');
  const [isAddingCode, setIsAddingCode] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'USER' | 'CODE';
    id: string;
    label: string;
  } | null>(null);

  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';
  const currentUid = auth.currentUser?.uid;

  useEffect(() => {
    const unsubUsers = onSnapshot(query(collection(db, "users"), orderBy("createdAt", "desc")), (snap) => {
      setUsers(snap.docs.map(d => ({ ...d.data(), uid: d.id }) as UserProfile));
    });
    const unsubCodes = onSnapshot(query(collection(db, "discountCodes"), orderBy("createdAt", "desc")), (snap) => {
      setCodes(snap.docs.map(d => ({ ...d.data(), id: d.id }) as any));
    });
    return () => { unsubUsers(); unsubCodes(); };
  }, []);

  const generateRandom8Char = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let res = '';
    for (let i = 0; i < 8; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCode(res);
  };

  const handleFinalDelete = async () => {
    if (!confirmDelete) return;
    const { type, id } = confirmDelete;
    
    try {
      if (type === 'USER') {
        await deleteDoc(doc(db, "users", id));
      } else {
        await deleteDoc(doc(db, "discountCodes", id));
      }
      setConfirmDelete(null);
    } catch (e) {
      console.error("Delete error:", e);
      alert("刪除失敗：" + e);
    }
  };

  const updateUserStatus = async (uid: string, status: AccountStatus) => {
    if (!uid) return;
    try {
      await updateDoc(doc(db, "users", uid), { 
        status, 
        isApproved: status === 'ACTIVE',
        lastUpdated: new Date().toISOString()
      });
    } catch (e) {
      alert("更新失敗：" + e);
    }
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    if (!uid || !isSuperAdmin) return;
    try {
      await updateDoc(doc(db, "users", uid), { role });
    } catch (e) {
      alert("變更角色失敗：" + e);
    }
  };

  const updateUserExpiry = async (uid: string, date: string | null) => {
    if (!uid || !isSuperAdmin) return;
    try {
      await updateDoc(doc(db, "users", uid), { expiryDate: date });
    } catch (e) {
      alert("變更期限失敗：" + e);
    }
  };

  const createCode = async () => {
    if (!newCode.trim()) return;
    const duration = isInfinite ? 'INFINITE' : customDays;
    
    try {
      await addDoc(collection(db, "discountCodes"), {
        code: newCode.trim().toUpperCase(),
        type: newCodeType,
        duration: duration,
        isActive: true,
        createdAt: new Date().toISOString()
      });
      setNewCode('');
      setIsAddingCode(false);
    } catch (e) {
      alert("建立失敗：" + e);
    }
  };

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-24 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 mb-2 px-1">
        {onBack && (
          <button onClick={onBack} className="p-2 bg-slate-100 rounded-xl text-slate-500">
            <ArrowLeft size={16} />
          </button>
        )}
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">管理後台</h3>
      </div>

      <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
        <button onClick={() => setActiveTab('USERS')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${activeTab === 'USERS' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>
          <Users size={16} /> 使用者
        </button>
        <button onClick={() => setActiveTab('CODES')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${activeTab === 'CODES' ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-400'}`}>
          <Ticket size={16} /> 折扣碼
        </button>
      </div>

      {activeTab === 'USERS' ? (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="搜尋 Email..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="w-full bg-white border border-slate-200 rounded-[1.5rem] py-4 pl-12 pr-4 text-xs font-bold focus:outline-none shadow-sm" />
          </div>
          <div className="space-y-3">
            {filteredUsers.map(user => {
              const isSelf = user.uid === currentUid;
              return (
                <div key={user.uid} className={`bg-white border rounded-[1.5rem] p-5 shadow-sm ${user.status === 'PENDING' ? 'border-amber-200 ring-2 ring-amber-50' : 'border-slate-100'}`}>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-full shrink-0 ${user.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'}`}>
                          {user.role === 'SUPER_ADMIN' ? <ShieldCheck size={18} /> : <Users size={18} />}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-slate-900 mono truncate">
                            {user.email} {isSelf && <span className="text-[8px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded ml-1">YOU</span>}
                          </h4>
                          <span className="text-[8px] font-black uppercase text-slate-400 block">{user.role} • {user.status}</span>
                        </div>
                      </div>
                      
                      {!isSelf && (
                        <div className="flex gap-2 shrink-0">
                          {user.status === 'PENDING' && <button onClick={() => updateUserStatus(user.uid, 'ACTIVE')} className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[10px] font-black uppercase">核准</button>}
                          {user.status === 'ACTIVE' && <button onClick={() => updateUserStatus(user.uid, 'BLOCKED')} className="px-3 py-1.5 bg-rose-50 text-rose-500 rounded-lg text-[10px] font-black uppercase">禁用</button>}
                          {user.status === 'BLOCKED' && <button onClick={() => updateUserStatus(user.uid, 'ACTIVE')} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase">解鎖</button>}
                          {isSuperAdmin && (
                            <button onClick={() => setConfirmDelete({ type: 'USER', id: user.uid, label: user.email })} className="p-2 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors shadow-sm">
                              <UserX size={16} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 超級管理員專用編輯區 */}
                    {isSuperAdmin && !isSelf && (
                      <div className="pt-4 border-t border-slate-50 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          <div className="flex-1 space-y-1.5">
                            <label className="flex items-center gap-1.5 text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">
                              <Shield size={10} /> 變更權限角色
                            </label>
                            <div className="flex bg-slate-100 p-1 rounded-xl">
                              <button 
                                onClick={() => updateUserRole(user.uid, 'USER')} 
                                className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${user.role === 'USER' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                              >
                                User
                              </button>
                              <button 
                                onClick={() => updateUserRole(user.uid, 'ADMIN')} 
                                className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${user.role === 'ADMIN' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                              >
                                Admin
                              </button>
                            </div>
                          </div>

                          <div className="flex-1 space-y-1.5">
                            <label className="flex items-center gap-1.5 text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">
                              <Calendar size={10} /> 調整到期日期
                            </label>
                            <div className="flex gap-2">
                              <input 
                                type="date" 
                                value={user.expiryDate ? user.expiryDate.split('T')[0] : ''} 
                                onChange={(e) => updateUserExpiry(user.uid, e.target.value ? new Date(e.target.value).toISOString() : null)}
                                className={`flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none mono ${!user.expiryDate ? 'opacity-40' : ''}`}
                              />
                              <button 
                                onClick={() => updateUserExpiry(user.uid, null)}
                                className={`p-2 rounded-xl border transition-all ${!user.expiryDate ? 'bg-amber-500 border-amber-500 text-white shadow-md' : 'bg-white border-slate-200 text-slate-400 hover:border-amber-200 hover:text-amber-500'}`}
                                title="設為永久"
                              >
                                <Infinity size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[7px] font-bold text-slate-300 uppercase tracking-tighter">UID: {user.uid}</span>
                          <span className="text-[7px] font-black text-blue-400 uppercase tracking-widest">
                            {user.expiryDate ? `Expires: ${new Date(user.expiryDate).toLocaleDateString()}` : 'Lifetime Access'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <button onClick={() => setIsAddingCode(!isAddingCode)} className="w-full bg-slate-900 text-white py-4 rounded-[1.5rem] text-xs font-black uppercase flex items-center justify-center gap-2">
            <Plus size={18} /> {isAddingCode ? '取消' : '建立新折扣碼'}
          </button>
          {isAddingCode && (
            <div className="bg-white border p-6 rounded-[2rem] space-y-5 shadow-lg animate-in slide-in-from-top-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">折扣碼代稱 (8碼)</label>
                <div className="flex gap-2">
                  <input type="text" maxLength={8} placeholder="例如: SPECIAL1" value={newCode} onChange={e => setNewCode(e.target.value.toUpperCase())} className="flex-1 bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm font-black focus:outline-none mono" />
                  <button onClick={generateRandom8Char} className="px-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 active:scale-95 transition-all">
                    <RefreshCw size={18} />
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">類型</label>
                  <select value={newCodeType} onChange={e => setNewCodeType(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-black focus:outline-none">
                    <option value="AUTH">一般授權碼</option>
                    <option value="ADMIN">管理授權碼</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">權限期限 (天)</label>
                  <div className="flex gap-2 min-w-0">
                    <input 
                      disabled={isInfinite}
                      type="number" 
                      value={customDays} 
                      onChange={e => setCustomDays(e.target.value)} 
                      className={`flex-1 min-w-0 bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs font-black focus:outline-none ${isInfinite ? 'opacity-30' : ''}`}
                    />
                    <button 
                      type="button"
                      onClick={() => setIsInfinite(!isInfinite)}
                      className={`shrink-0 px-3 h-[42px] rounded-xl border transition-all flex items-center gap-1 ${isInfinite ? 'bg-amber-500 border-amber-500 text-white' : 'bg-white border-slate-200 text-slate-400'}`}
                    >
                      <Infinity size={14} />
                      <span className="text-[8px] font-black uppercase whitespace-nowrap">永久</span>
                    </button>
                  </div>
                </div>
              </div>
              
              <button onClick={createCode} className="w-full bg-blue-600 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-100 active:scale-95 transition-transform">建立折扣碼</button>
            </div>
          )}
          <div className="space-y-3">
            {codes.map((code) => (
              <div key={code.id} className="bg-white border border-slate-100 rounded-[1.5rem] p-5 flex items-center justify-between shadow-sm">
                <div className="min-w-0">
                  <h4 className="text-sm font-black mono text-slate-900 truncate">{code.code}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-1.5 py-0.5 bg-slate-100 text-[7px] font-black text-slate-500 rounded uppercase">{code.type}</span>
                    <span className="flex items-center gap-1 text-[7px] font-black text-blue-500 uppercase">
                      {code.duration === 'INFINITE' ? <Infinity size={10} /> : <Clock size={10} />}
                      {code.duration === 'INFINITE' ? '永久授權' : `${code.duration} 天`}
                    </span>
                  </div>
                </div>
                <button onClick={() => setConfirmDelete({ type: 'CODE', id: code.id!, label: code.code })} className="p-2 text-rose-200 hover:text-rose-500 transition-colors shrink-0"><Trash2 size={18} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 text-center shadow-2xl border border-slate-100 animate-in zoom-in duration-300">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={32} strokeWidth={2.5} />
            </div>
            
            <h3 className="text-xl font-black text-slate-900 mb-2">確定要刪除嗎？</h3>
            <p className="text-[11px] font-bold text-slate-500 mb-8 uppercase tracking-widest leading-relaxed">
              您即將移除 {confirmDelete.type === 'USER' ? '使用者帳號' : '折扣碼'}:<br/>
              <span className="text-rose-600 font-black mono mt-1 block">{confirmDelete.label}</span>
              <span className="mt-2 block text-[9px] text-slate-400">此動作將無法復原</span>
            </p>

            <div className="flex flex-col gap-3">
              <button 
                onClick={handleFinalDelete}
                className="w-full py-4 bg-rose-500 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-rose-200 hover:bg-rose-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Check size={16} strokeWidth={3} /> 確認刪除
              </button>
              <button 
                onClick={() => setConfirmDelete(null)}
                className="w-full py-4 bg-slate-100 text-slate-500 font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-200 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <X size={16} strokeWidth={3} /> 取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanelView;