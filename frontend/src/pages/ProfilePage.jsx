import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, KeyRound, Save, UserRound } from "lucide-react";
import { api, assetUrl } from "../lib/api";
import { useAuth } from "../features/auth/authContext";
import EmailVerificationNotice from "../components/EmailVerificationNotice";

export default function ProfilePage() {
  const { user, ready, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [message, setMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [queryForm, setQueryForm] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const query = useQuery({ queryKey: ["profile"], queryFn: async () => (await api.get("/users/me")).data.user, enabled: Boolean(user) });
  const preview = useMemo(() => photo ? URL.createObjectURL(photo) : "", [photo]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  if (!ready) return <section className="section-wrap page-state">بنتأكد من حسابك…</section>;
  if (!user) return <Navigate to="/login" replace />;
  if (query.isPending) return <section className="section-wrap page-state">بنفتح بياناتك…</section>;
  if (query.isError) return <section className="section-wrap page-state"><h1>حصلت مشكلة في بيانات الحساب.</h1></section>;

  const values = queryForm || query.data;
  const saveProfile = async (event) => {
    event.preventDefault(); setMessage("");
    try {
      let body = { first_name: values.first_name, last_name: values.last_name };
      if (photo) {
        body = new FormData();
        body.append("first_name", values.first_name);
        body.append("last_name", values.last_name);
        body.append("image", photo);
      }
      const result = await api.patch("/users/me", body);
      setQueryForm(result.data.user); setPhoto(null);
      await refreshUser();
      await client.invalidateQueries({ queryKey: ["profile"] });
      setMessage("اتحفظت بياناتك وصورة الحساب.");
    } catch (error) { setMessage(error.message); }
  };
  const changePassword = async (event) => {
    event.preventDefault(); setPasswordMessage("");
    try {
      const result = await api.post("/auth/change-password", passwords);
      setPasswordMessage(result.message || "اتغيرت كلمة المرور. سجّل دخولك بكلمة المرور الجديدة.");
      await logout();
      navigate("/login", { replace: true, state: { notice: "تم تغيير كلمة المرور. سجّل دخولك من جديد." } });
    } catch (error) { setPasswordMessage(error.message); }
  };

  return <section className="profile-page section-wrap">
    <span className="eyebrow">حسابك / الإعدادات</span>
    <h1>بيانات <em>حسابك.</em></h1>
    <EmailVerificationNotice />
    <div className="profile-settings-grid">
      <form className="profile-form profile-panel" onSubmit={saveProfile}>
        <div className="profile-panel__heading"><span className="profile-panel__icon"><UserRound size={19} /></span><div><h2>البيانات الشخصية</h2><p>حدّث اسمك وصورة ملفك الشخصي.</p></div></div>
        <div className="profile-photo-row">{preview || values.image ? <img className="profile-avatar" src={preview || assetUrl(values.image)} alt={`صورة ${values.first_name}`} /> : <span className="profile-avatar profile-avatar--empty"><UserRound /></span>}<label className="photo-picker"><Camera size={16} /> تغيير الصورة<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file && file.size > 2 * 1024 * 1024) { setMessage("حجم الصورة لازم يكون أقل من ٢MB."); event.target.value = ""; return; } setMessage(""); setPhoto(file || null); }} /><small>JPG أو PNG أو WEBP · حتى ٢MB</small></label></div>
        <label>الاسم الأول<input required minLength={3} maxLength={32} value={values.first_name || ""} onChange={(event) => setQueryForm({ ...values, first_name: event.target.value })} /></label>
        <label>اسم العائلة<input required minLength={3} maxLength={32} value={values.last_name || ""} onChange={(event) => setQueryForm({ ...values, last_name: event.target.value })} /></label>
        <label>البريد الإلكتروني<input disabled value={values.email || ""} /></label>
        <button className="button button--dark" type="submit"><Save size={16} /> حفظ التغييرات</button>
        {message && <p className="inline-message" role="status">{message}</p>}
      </form>

      <form className="profile-form profile-panel" onSubmit={changePassword}>
        <div className="profile-panel__heading"><span className="profile-panel__icon"><KeyRound size={19} /></span><div><h2>الأمان وكلمة المرور</h2><p>استخدم كلمة مرور جديدة لا تقل عن ٨ أحرف.</p></div></div>
        <label>كلمة المرور الحالية<input type="password" autoComplete="current-password" minLength={1} maxLength={72} required value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} /></label>
        <label>كلمة المرور الجديدة<input type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} /></label>
        <label>تأكيد كلمة المرور الجديدة<input type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={passwords.confirmPassword} onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })} /></label>
        <button className="button button--dark" type="submit">تغيير كلمة المرور</button>
        {passwordMessage && <p className="inline-message" role="status">{passwordMessage}</p>}
        <Link className="profile-forgot-link" to="/forgot-password">نسيت كلمة المرور الحالية؟</Link>
      </form>
    </div>
  </section>;
}
