import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpLeft, MoveUpLeft } from "lucide-react";
import { useAuth } from "../features/auth/authContext";

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const { user, ready, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const avatarPreview = useMemo(() => avatar ? URL.createObjectURL(avatar) : "", [avatar]);
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);
  if (!ready) return <section className="section-wrap page-state">بنتأكد من حسابك…</section>;
  if (user) return <Navigate to="/account" replace />;
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      if (isRegister) {
        const details = new FormData();
        Object.entries(form).forEach(([key, value]) => details.append(key, value));
        if (avatar) details.append("image", avatar);
        await register(details);
        navigate("/account", { replace: true });
      } else {
        await login({ email: form.email, password: form.password });
        navigate("/account", { replace: true });
      }
    } catch (issue) { setError(issue.message); }
    finally { setBusy(false); }
  };
  return <section className="auth-page section-wrap"><div className="auth-aside"><span className="eyebrow">مساحة E-Shop / {isRegister ? "٠٢" : "٠١"}</span><h1>{isRegister ? <>حسابك،<br /><em>على مهل.</em></> : <>أهلًا<br /><em>بعودتك.</em></>}</h1><p>{isRegister ? "اعمل حساب عشان تحفظ اختياراتك وتتابع طلباتك." : "اختياراتك وسلتك مستنيينك في مكان واحد."}</p><span className="auth-aside__mark">E-Shop ↖</span></div><form className="auth-form" onSubmit={submit} encType={isRegister ? "multipart/form-data" : undefined}><div className="form-heading"><span className="eyebrow">{isRegister ? "حساب جديد" : "الدخول للحساب"}</span><h2>{isRegister ? "نبدأ بالأساسيات." : "كمل من هنا."}</h2></div>{isRegister && <div className="form-row"><label>الاسم الأول<input autoComplete="given-name" name="first_name" required minLength={3} value={form.first_name} onChange={update} /></label><label>اسم العائلة<input autoComplete="family-name" name="last_name" required minLength={3} value={form.last_name} onChange={update} /></label></div>}<label>البريد الإلكتروني<input type="email" name="email" autoComplete="email" required value={form.email} onChange={update} /></label><label>كلمة المرور<input type="password" name="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 8 : 1} value={form.password} onChange={update} /></label>{isRegister && <div className="avatar-picker"><label htmlFor="register-avatar">صورة الملف الشخصي <small>اختياري · JPG أو PNG أو WEBP حتى ٢MB</small></label><input id="register-avatar" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file && file.size > 2 * 1024 * 1024) { setError("حجم صورة الملف الشخصي لازم يكون أقل من ٢MB."); event.target.value = ""; return; } setError(""); setAvatar(file || null); }} />{avatarPreview && <img src={avatarPreview} alt="معاينة صورة الملف الشخصي" />}</div>}{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}<button className="button button--dark button--wide" disabled={busy}>{busy ? "لحظة واحدة…" : isRegister ? "إنشاء الحساب" : "تسجيل الدخول"}<ArrowUpLeft size={17} /></button><p className="auth-switch">{isRegister ? "عندك حساب بالفعل؟" : "أول مرة هنا؟"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "سجّل دخولك" : "اعمل حساب"} <MoveUpLeft size={14} /></Link></p>{!isRegister && <p className="auth-help"><Link to="/forgot-password">نسيت كلمة المرور؟</Link> تقدر تدخل قبل تفعيل البريد، ونحتاج تفعيله قبل أول طلب.</p>}</form></section>;
}
