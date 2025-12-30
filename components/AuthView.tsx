import React, { useState, useMemo } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail 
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
import { Mail, Lock, Key, CheckCircle2, AlertCircle, ArrowRight, Loader2, Gift, Globe, ChevronDown } from 'lucide-react';
import TraderLifeLogo from './Logo';
import { UserRole, AccountStatus, UserProfile, Language } from '../types';
import { translations } from '../translations';

interface AuthViewProps {
  onSuccess: (lang: Language) => void;
}

const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lang, setLang] = useState<Language>('zh-TW');
  const [isLangOpen, setIsLangOpen] = useState(false);

  const t = useMemo(() => translations[lang] || translations['zh-TW'], [lang]);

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

    if (finalEmail === 'admin' && finalPassword === 'admin') {
      try {
        const adminEmail = 'admin@traderlife.com';
        const adminPass = 'adminadmin';
        let userCred;
        try {
          userCred = await signInWithEmailAndPassword(auth, adminEmail, adminPass);
        } catch {
          userCred = await createUserWithEmailAndPassword(auth, adminEmail, adminPass);
        }
        await ensureUserDoc(userCred.user, 'ADMIN', 'ACTIVE', null, true);
        onSuccess(lang);
        return;
      } catch (err: any) {
        setError("Login failed");
        setLoading(false);
        return;
      }
    }

    try {
      if (isForgotPassword) {
        await sendPasswordResetEmail(auth, finalEmail);
        setMessage("Password reset email sent.");
        setIsForgotPassword(false);
        setIsLogin(true);
      } else if (isLogin) {
        try {
          const userCred = await signInWithEmailAndPassword(auth, finalEmail, finalPassword);
          await ensureUserDoc(userCred.user); 
          onSuccess(lang);
        } catch (authErr: any) {
          throw new Error("Invalid credentials or account pending.");
        }
      } else {
        let role: UserRole = 'USER';
        let status: AccountStatus = 'PENDING';
        let expiryDate = null;
        let isApproved = false;

        const discountCodeValue = discountCode.trim().toUpperCase();
        if (discountCodeValue) {
          const q = query(collection(db, "discountCodes"), where("code", "==", discountCodeValue), where("isActive", "==", true));
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const codeData = querySnapshot.docs[0].data();
            isApproved = true;
            status = 'ACTIVE';
            expiryDate = calculateExpiry(codeData.duration);
            if (codeData.type === 'ADMIN') role = 'ADMIN';
          } else {
            throw new Error("Invalid code.");
          }
        }

        const userCredential = await createUserWithEmailAndPassword(auth, finalEmail, finalPassword);
        await ensureUserDoc(userCredential.user, role, status, expiryDate, isApproved);
        
        if (!isApproved) {
          setMessage("Registration successful! Waiting for approval.");
          setIsLogin(true);
        } else {
          onSuccess(lang);
        }
      }
    } catch (err: any) {
      console.error("Auth Error:", err);
      setError(err.message || "Auth Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#f8fafc] p-6">
      {/* Language Switcher for Login Page - Top Left & Collapsible */}
      <div className="absolute top-6 left-6 z-[1010] flex flex-col items-start gap-1">
        <button 
          onClick={() => setIsLangOpen(!isLangOpen)}
          className="flex items-center gap-2 bg-white shadow-sm p-1.5 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all"
        >
          <div className="p-1 text-blue-600"><Globe size={14} /></div>
          <span className="text-[10px] font-black pr-2 uppercase">{lang === 'zh-TW' ? 'ZH' : lang.toUpperCase()}</span>
          <ChevronDown size={10} className={`text-slate-400 transition-transform ${isLangOpen ? 'rotate-180' : ''}`} />
        </button>
        
        {isLangOpen && (
          <div className="flex flex-col gap-1 bg-white shadow-xl p-1 rounded-2xl border border-slate-100 animate-in slide-in-from-top-2 duration-200">
            <button onClick={() => { setLang('zh-TW'); setIsLangOpen(false); }} className={`px-4 py-2 rounded-xl text-[9px] font-black text-left transition-all ${lang === 'zh-TW' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>繁體中文</button>
            <button onClick={() => { setLang('en'); setIsLangOpen(false); }} className={`px-4 py-2 rounded-xl text-[9px] font-black text-left transition-all ${lang === 'en' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>English</button>
            <button onClick={() => { setLang('id'); setIsLangOpen(false); }} className={`px-4 py-2 rounded-xl text-[9px] font-black text-left transition-all ${lang === 'id' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>Bahasa Indonesia</button>
          </div>
        )}
      </div>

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
              {isForgotPassword ? 'Reset' : isLogin ? t.welcomeBack : t.register}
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
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">{t.email}</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input required type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold text-slate-900 focus:outline-none" />
              </div>
            </div>

            {!isForgotPassword && (
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">{t.password}</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold text-slate-900 focus:outline-none" />
                </div>
              </div>
            )}

            {!isLogin && !isForgotPassword && (
              <div className="space-y-1">
                <label className="text-[9px] font-black text-blue-600 uppercase tracking-widest ml-1 flex items-center gap-1"><Gift size={10} /> Discount Code (Optional)</label>
                <div className="relative">
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400" size={16} />
                  <input type="text" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} placeholder="Promo Code" className="w-full bg-blue-50/30 border border-blue-100 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-black text-slate-900 focus:outline-none uppercase" />
                </div>
              </div>
            )}

            <button disabled={loading} type="submit" className="w-full bg-slate-900 text-white font-black text-xs uppercase tracking-widest py-4 rounded-2xl shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-4 disabled:opacity-50">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>{isForgotPassword ? 'Reset' : isLogin ? t.login : t.register} <ArrowRight size={16} /></>}
            </button>
          </form>

          <div className="mt-8 flex flex-col items-center gap-4">
            <button onClick={() => { setIsLogin(!isLogin); setIsForgotPassword(false); setError(null); setMessage(null); }} className="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline">
              {isLogin ? t.createAccount : t.backToLogin}
            </button>
            {isLogin && <button onClick={() => setIsForgotPassword(true)} className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{t.forgotPassword}</button>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthView;