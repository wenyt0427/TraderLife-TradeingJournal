import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
  doc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { auth, db } from '../firebase';
import { Mail, Lock, Key, CheckCircle2, AlertCircle, ArrowRight, Loader2, Gift, CheckSquare, Square, Eye, EyeOff } from 'lucide-react';
import TraderLifeLogo from './Logo';
import { UserRole, AccountStatus, UserProfile } from '../types';

interface AuthViewProps {
  onSuccess: () => void;
}

const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [discountCode, setDiscountCode] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const calculateExpiry = (duration: string) => {
    if (duration === 'INFINITE') return null;
    const days = parseInt(duration);
    if (isNaN(days)) return null;
    const now = new Date();
    const expiry = new Date(now);
    expiry.setDate(now.getDate() + days);
    return expiry.toISOString();
  };

  const ensureUserDoc = async (user: any, role: UserRole = 'USER', status: AccountStatus = 'PENDING', expiryDate: string | null = null, isApproved: boolean = false) => {
    const userDocRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(userDocRef);
    if (!docSnap.exists()) {
      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email,
        role: role,
        status: status,
        expiryDate: expiryDate,
        isApproved: isApproved,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      }, { merge: true });
    } else {
      await setDoc(userDocRef, { lastLogin: new Date().toISOString() }, { merge: true });
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const finalEmail = email.trim();
    const finalPassword = password.trim();

    try {
      // 根據「記住帳號」設定持久性
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

      // 處理特權登入
      if (finalEmail === 'admin' && finalPassword === 'admin') {
        const adminEmail = 'admin@traderlife.com';
        const adminPass = 'adminadmin';
        let userCred;
        try {
          userCred = await signInWithEmailAndPassword(auth, adminEmail, adminPass);
        } catch {
          userCred = await createUserWithEmailAndPassword(auth, adminEmail, adminPass);
        }
        await ensureUserDoc(userCred.user, 'ADMIN', 'ACTIVE', null, true);
        onSuccess();
        return;
      }

      if (isForgotPassword) {
        await sendPasswordResetEmail(auth, finalEmail);
        setMessage("密碼重設郵件已寄出。");
        setIsForgotPassword(false);
        setIsLogin(true);
      } else if (isLogin) {
        try {
          const userCred = await signInWithEmailAndPassword(auth, finalEmail, finalPassword);
          await ensureUserDoc(userCred.user); 
          onSuccess();
        } catch (authErr: any) {
          throw new Error("帳號或密碼錯誤。如果是新帳號，請等待管理員核准。");
        }
      } else {
        let role: UserRole = 'USER';
        let status: AccountStatus = 'PENDING';
        let expiryDate = null;
        let isApproved = false;

        if (discountCode.trim()) {
          const q = query(collection(db, "discountCodes"), where("code", "==", discountCode.trim().toUpperCase()), where("isActive", "==", true));
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const codeData = querySnapshot.docs[0].data();
            isApproved = true;
            status = 'ACTIVE';
            expiryDate = calculateExpiry(codeData.duration);
            if (codeData.type === 'ADMIN') role = 'ADMIN';
          } else {
            throw new Error("無效的推薦碼。");
          }
        }

        const userCredential = await createUserWithEmailAndPassword(auth, finalEmail, finalPassword);
        await ensureUserDoc(userCredential.user, role, status, expiryDate, isApproved);
        
        if (!isApproved) {
          setMessage("註冊成功！請等待管理員進行審核。");
          setIsLogin(true);
        } else {
          onSuccess();
        }
      }
    } catch (err: any) {
      let errorMsg = "身份驗證發生問題。";
      if (err.code === 'auth/email-already-in-use') errorMsg = "此 Email 已經註冊過了，請直接登入。";
      if (err.code === 'auth/invalid-email') errorMsg = "Email 格式不正確。";
      if (err.code === 'auth/weak-password') errorMsg = "密碼太簡單（至少需要 6 位數）。";
      setError(err.message || errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#f8fafc] p-6">
      <div className="relative w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-white p-4 rounded-3xl shadow-xl border border-slate-100 mb-4">
            <TraderLifeLogo size={64} />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">
            Trader<span className="text-blue-600">Life</span>
          </h1>
        </div>

        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-8 md:p-10">
          <div className="mb-8">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {isForgotPassword ? '重設密碼' : isLogin ? '歡迎回來' : '建立帳號'}
            </h2>
            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Smart Journal Engine</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {error && (
              <div className="flex items-start gap-3 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-[10px] font-bold leading-relaxed">
                <AlertCircle size={16} className="shrink-0 mt-0.5" /> 
                <span>{error}</span>
              </div>
            )}
            {message && (
              <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-600 text-xs font-bold">
                <CheckCircle2 size={16} /> {message}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Email / Account</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input required type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold text-slate-900 focus:outline-none" />
              </div>
            </div>

            {!isForgotPassword && (
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input required type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-12 text-xs font-bold text-slate-900 focus:outline-none" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {!isForgotPassword && isLogin && (
              <div className="flex items-center gap-2 mt-2 ml-1 cursor-pointer" onClick={() => setRememberMe(!rememberMe)}>
                {rememberMe ? <CheckSquare size={16} className="text-blue-600" /> : <Square size={16} className="text-slate-300" />}
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">記住帳號</span>
              </div>
            )}

            {!isLogin && !isForgotPassword && (
              <div className="space-y-1">
                <label className="text-[9px] font-black text-blue-600 uppercase tracking-widest ml-1 flex items-center gap-1"><Gift size={10} /> Discount Code (Optional)</label>
                <div className="relative">
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400" size={16} />
                  <input type="text" value={discountCode} onChange={(e) => setDiscountCode(e.target.value.toUpperCase())} placeholder="推薦碼" className="w-full bg-blue-50/30 border border-blue-100 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-black text-slate-900 focus:outline-none uppercase" />
                </div>
              </div>
            )}

            <button disabled={loading} type="submit" className="w-full bg-slate-900 text-white font-black text-xs uppercase tracking-widest py-4 rounded-2xl shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-4 disabled:opacity-50">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>{isForgotPassword ? '重設密碼' : isLogin ? '進入系統' : '註冊'} <ArrowRight size={16} /></>}
            </button>
          </form>

          <div className="mt-8 flex flex-col items-center gap-4">
            <button onClick={() => { setIsLogin(!isLogin); setIsForgotPassword(false); setError(null); setMessage(null); }} className="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline">
              {isLogin ? '建立新帳號' : '返回登入'}
            </button>
            {isLogin && <button onClick={() => setIsForgotPassword(true)} className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">忘記密碼？</button>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthView;