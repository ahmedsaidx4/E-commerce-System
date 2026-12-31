import { useState } from "react";
import { MailCheck } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";

export default function EmailVerificationNotice() {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (!user || user.emailVerificationStatus) return null;

  const resend = async () => {
    setBusy(true);
    setMessage("");
    try {
      const result = await api.post("/auth/resend-verification", {});
      setMessage(result.message || "بعتنالك رابط تفعيل جديد.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return <aside className="email-verification-notice" role="status">
    <span className="email-verification-notice__icon"><MailCheck size={19} /></span>
    <div><strong>فعّل بريدك الإلكتروني</strong><p>تقدر تستخدم حسابك عادي. هنطلب تأكيد البريد قبل إتمام أي طلب.</p>{message && <small>{message}</small>}</div>
    <button type="button" onClick={resend} disabled={busy}>{busy ? "جاري الإرسال…" : "إعادة إرسال رابط التفعيل"}</button>
  </aside>;
}
