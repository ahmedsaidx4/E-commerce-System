import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, LayoutDashboard, Store } from "lucide-react";
import { useAuth } from "../features/auth/authContext";
import AdminPage from "../pages/AdminPage";

export default function AdminLayout() {
  const { user, ready } = useAuth();
  if (!ready) return <main className="admin-loading">بنتأكد من صلاحيات الدخول…</main>;
  if (!user || user.role !== "Admin") return <Navigate to="/account" replace />;

  return <div className="admin-shell" dir="rtl">
    <aside className="admin-sidebar">
      <Link to="/admin" className="admin-brand"><span className="admin-brand__mark"><LayoutDashboard size={20} /></span><span>إدارة المتجر<small>E-Shop / لوحة التحكم</small></span></Link>
      <div className="admin-sidebar__section">مساحة العمل</div>
      <div className="admin-sidebar__active"><Store size={17} /> المتجر</div>
      <Link className="admin-sidebar__back" to="/"><ArrowLeft size={16} /> العودة للمتجر</Link>
      <div className="admin-sidebar__user"><span>{user.first_name?.slice(0, 1) || "م"}</span><div><strong>{user.first_name}</strong><small>مدير المتجر</small></div></div>
    </aside>
    <div className="admin-shell__main"><header className="admin-topbar"><div><span className="admin-topbar__eyebrow">مساحة خاصة</span><strong>لوحة إدارة E-Shop</strong></div><Link to="/" className="admin-topbar__store">عرض واجهة المتجر <ArrowLeft size={15} /></Link></header><AdminPage /></div>
  </div>;
}
