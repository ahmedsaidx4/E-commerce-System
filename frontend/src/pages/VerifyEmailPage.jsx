import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, MailCheck } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";

export default function VerifyEmailPage() {
  const { userId, token } = useParams();
  const { refreshUser } = useAuth();
  const [state, setState] = useState({ status: "loading", message: "بنتأكد من رابط التفعيل…" });

  useEffect(() => {
    let active = true;
    api.get(`/auth/verify-email/${userId}/${token}`)
      .then(async (result) => {
        await refreshUser().catch(() => {});
        if (active) setState({ status: "success", message: result.message || "تم تفعيل بريدك الإلكتروني." });
      })
      .catch((error) => {
        if (active) setState({ status: "error", message: error.message || "الرابط غير صالح أو انتهت صلاحيته." });
      });
    return () => { active = false; };
  }, [userId, token, refreshUser]);

  return <section className="verify-email-page section-wrap">
    <span className={`verify-email-page__icon verify-email-page__icon--${state.status}`}>{state.status === "loading" ? <MailCheck /> : state.status === "success" ? <CheckCircle2 /> : <CircleAlert />}</span>
    <span className="eyebrow">تأكيد البريد الإلكتروني</span>
    <h1>{state.status === "success" ? "بريدك اتفعل." : state.status === "error" ? "الرابط محتاج مراجعة." : "لحظة واحدة…"}</h1>
    <p role="status">{state.message}</p>
    {state.status === "success" && <Link className="button button--dark" to="/account">العودة لحسابك</Link>}
    {state.status === "error" && <Link className="text-link" to="/account">ارجع للحساب واطلب رابط جديد</Link>}
  </section>;
}
