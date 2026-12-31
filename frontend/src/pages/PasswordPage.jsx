import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpLeft } from "lucide-react";
import { api } from "../lib/api";

export default function PasswordPage({ reset = false }) {
  const { userId, token } = useParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      const result = reset
        ? await api.post(`/auth/reset-password/${userId}/${token}`, { newPassword: password, confirmPassword })
        : await api.post("/auth/forgot-password", { email });
      setMessage(result.message || (reset ? "كلمة المرور اتغيرت. تقدر تسجل دخولك." : "لو البريد مسجل، هيوصلك رابط إعادة التعيين."));
    } catch (issue) { setError(issue.message); }
    finally { setBusy(false); }
  };
  return <section className="auth-page section-wrap"><div className="auth-aside"><span className="eyebrow">إعدادات الحساب / ٠٣</span><h1>{reset ? <>بداية<br /><em>جديدة.</em></> : <>نرجّعلك<br /><em>المفتاح.</em></>}</h1><p>{reset ? "اختار كلمة مرور جديدة لحسابك." : "هنبعت لك رابط آمن على بريدك المسجل."}</p></div><form className="auth-form" onSubmit={submit}><div className="form-heading"><span className="eyebrow">{reset ? "تغيير كلمة المرور" : "استعادة الدخول"}</span><h2>{reset ? "كلمة مرور جديدة." : "ابعت الرابط."}</h2></div>{reset ? <><label>كلمة المرور الجديدة<input type="password" required minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>تأكيد كلمة المرور<input type="password" required minLength={8} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label></> : <label>البريد الإلكتروني<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>}{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}<button className="button button--dark button--wide" disabled={busy}>{busy ? "لحظة واحدة…" : reset ? "حفظ كلمة المرور" : "إرسال الرابط"}<ArrowUpLeft size={17} /></button><p className="auth-switch"><Link to="/login">العودة لتسجيل الدخول ↖</Link></p></form></section>;
}
