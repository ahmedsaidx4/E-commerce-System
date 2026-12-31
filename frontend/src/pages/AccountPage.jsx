import { Link, Navigate } from "react-router-dom";
import { ArrowUpLeft, LogOut, Package, Settings2, UserRound } from "lucide-react";
import { useAuth } from "../features/auth/authContext";
import { assetUrl } from "../lib/api";
import EmailVerificationNotice from "../components/EmailVerificationNotice";

export default function AccountPage() {
  const { user, ready, logout } = useAuth();
  if (!ready) return <section className="section-wrap page-state">بنتأكد من حسابك…</section>;
  if (!user) return <Navigate to="/login" replace />;
  return <section className="account-page section-wrap"><div className="account-welcome">{user.image ? <img className="account-avatar" src={assetUrl(user.image)} alt={`صورة ${user.first_name}`} /> : <span className="account-avatar account-avatar--empty"><UserRound /></span>}<div><span className="eyebrow">حساب E-Shop / ٠١</span><h1>أهلًا،<br /><em>{user.first_name || "صاحب الاختيارات"}.</em></h1></div></div><EmailVerificationNotice /><div className="account-actions"><Link to="/orders"><Package /><span><strong>طلباتي</strong><small>تابع الطلبات والحالة</small></span><ArrowUpLeft /></Link><Link to="/profile"><UserRound /><span><strong>بياناتي وكلمة المرور</strong><small>حدّث بياناتك وصورة حسابك وكلمة المرور</small></span><ArrowUpLeft /></Link>{user.role === "Admin" && <Link to="/admin"><Settings2 /><span><strong>إدارة المتجر</strong><small>المنتجات والتصنيفات والطلبات</small></span><ArrowUpLeft /></Link>}<button onClick={logout}><LogOut /><span><strong>تسجيل الخروج</strong><small>نلتقي قريبًا</small></span><ArrowUpLeft /></button></div></section>;
}
