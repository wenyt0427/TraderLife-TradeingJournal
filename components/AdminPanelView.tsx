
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
  ChevronDown,
  CalendarDays,
  Edit2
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

  // 編輯期限狀態
  const [editingExpiryUid, setEditingExpiryUid] = useState<string | null>(null);
  const [tempExpiryDate, setTempExpiryDate] = useState('');

  // 刪除確認彈窗狀態
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'USER' | 'CODE';
    id: string;
    label: string;
  } | null>(null);

  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';
  const isAdmin = currentUserRole === 'ADMIN' || isSuperAdmin;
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
      await updateDoc(doc(db, "users", uid), { 
        role,
        lastUpdated: new Date().toISOString()
      });
    } catch (e) {
      alert("更新角色失敗：" + e);
    }
  };

  const updateUserExpiry = async (uid: string, mode: 'DATE' | 'INFINITE') => {
    if (!uid || !isAdmin) return;
    try {
      let expiryDate: string | null = null;
      if (mode === 'DATE') {
        if (!tempExpiryDate) {
          alert("請選擇有效的日期");
          return;
        }
        const date = new Date(tempExpiryDate);
        date.setHours(23, 59, 59, 999);
        expiryDate = date.toISOString();
      }
      
      await updateDoc(doc(db, "users", uid), { 
        expiryDate,
        lastUpdated: new Date().toISOString()
      });
      setEditingExpiryUid(null);
    } catch (e) {
      alert("更新期限失敗：" + e);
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

  const getRemainingDays = (expiryDate: string | null) => {
    if (!expiryDate) return "永久";
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "已過期";
    return `${diffDays} 天`;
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
              const remainingLabel = getRemainingDays(user.expiryDate);
              const isExpired = remainingLabel === "已過期";
              const isEditing = editingExpiryUid === user.uid;
              
              return (
                <div key={user.uid} className={`bg-white border rounded-[1.5rem] p-5 shadow-sm ${user.status === 'PENDING' ? 'border-amber-200 ring-2 ring-amber-50' : 'border-slate-100'}`}>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-full shrink-0 ${user.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'}`}>
                          {user.role === 'SUPER_ADMIN' ? <ShieldCheck size={18} /> : user.role === 'ADMIN' ? <ShieldCheck size={18} className="opacity-60" /> : <Users size={18} />}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-slate-900 mono truncate">
                            {user.email} {isSelf && <span className="text-[8px] font-black bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded ml-1">YOU</span>}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[8px] font-black uppercase text-slate-400">{user.role} • {user.status}</span>
                            <span className="text-slate-300 text-[8px]">•</span>
                            <button 
                              disabled={isSelf || !isAdmin}
                              onClick={() => {
                                setEditingExpiryUid(isEditing ? null : user.uid);
                                // 初始化為現有的到期日或預設為今天
                                if (user.expiryDate) {
                                  setTempExpiryDate(new Date(user.expiryDate).toISOString().split('T')[0]);
                                } else {
                                  setTempExpiryDate(new Date().toISOString().split('T')[0]);
                                }
                              }}
                              className={`flex items-center gap-0.5 text-[8px] font-black uppercase transition-all ${!user.expiryDate ? 'text-amber-500' : isExpired ? 'text-rose-500' : 'text-blue-500'} ${!isSelf && isAdmin ? 'hover:scale-105 active:scale-95' : ''}`}
                            >
                              <Clock size={8} /> {remainingLabel}
                              {!isSelf && isAdmin && <Edit2 size={7} className="ml-0.5 opacity-60" />}
                            </button>
                          </div>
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

                    {/* 期限編輯區塊 - 僅限管理員修改非本人帳號 */}
                    {isEditing && !isSelf && isAdmin && (
                      <div className="pt-3 border-t border-slate-50 animate-in slide-in-from-top-2">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">設定到期日期</span>
                          <button onClick={() => setEditingExpiryUid(null)} className="text-slate-400"><X size={14} /></button>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="flex gap-2">
                            <input 
                              type="date" 
                              value={tempExpiryDate} 
                              onChange={e => setTempExpiryDate(e.target.value)} 
                              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[10px] font-black focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                            <button 
                              onClick={() => updateUserExpiry(user.uid, 'DATE')}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-[9px] font-black uppercase whitespace-nowrap"
                            >
                              儲存日期
                            </button>
                          </div>
                          <button 
                            onClick={() => updateUserExpiry(user.uid, 'INFINITE')}
                            className="w-full py-2.5 bg-amber-500 text-white rounded-lg text-[9px] font-black uppercase flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <Infinity size={14} /> 設定為永久授權
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 角色管理區塊 - 僅限超級管理員修改非本人帳號 */}
                    {isSuperAdmin && !isSelf && (
                      <div className="pt-3 border-t border-slate-50 flex items-center justify-between">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">修改權限角色</span>
                        <div className="relative">
                          <select 
                            value={user.role}
                            onChange={(e) => updateUserRole(user.uid, e.target.value as UserRole)}
                            className="appearance-none bg-slate-50 border border-slate-100 rounded-lg pl-3 pr-8 py-1.5 text-[10px] font-black text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          >
                            <option value="USER">USER (一般用戶)</option>
                            <option value="ADMIN">ADMIN (管理員)</option>
                            <option value="SUPER_ADMIN">SUPER_ADMIN (超級管理員)</option>
                          </select>
                          <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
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

      {/* 自定義確認刪除彈窗 */}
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
