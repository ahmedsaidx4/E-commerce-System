import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpLeft, PackageOpen } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";
import { money } from "../utils/formatters";

const labels = { pending: "قيد المراجعة", confirmed: "تم التأكيد", processing: "قيد التجهيز", shipped: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي" };

export default function OrdersPage() {
  const { user, ready } = useAuth();
  const query = useQuery({ queryKey: ["orders"], queryFn: async () => (await api.get("/orders?limit=50")).data.orders, enabled: Boolean(user) });
  if (!ready) return <section className="section-wrap page-state">بنتأكد من حسابك…</section>;
  if (!user) return <Navigate to="/login" replace />;
  return <section className="orders-page section-wrap"><span className="eyebrow">حسابك / سجل الطلبات</span><h1>حاجاتك <em>في الطريق.</em></h1>{query.isPending ? <p className="loading-line">بنراجع طلباتك…</p> : query.isError ? <p className="notice">مش قادرين نحمّل الطلبات دلوقتي.</p> : !query.data?.length ? <div className="empty-state"><PackageOpen /><h2>لسه مفيش طلبات.</h2><Link className="text-link" to="/products">اختار أول قطعة ↖</Link></div> : <div className="orders-list">{query.data.map((order) => <Link className="order-row" key={order._id} to={`/orders/${order._id}`}><span className="eyebrow">طلب / {order._id.slice(-7).toUpperCase()}</span><strong>{money(order.total)}</strong><span className={`order-status order-status--${order.orderStatus}`}>{labels[order.orderStatus] || order.orderStatus}</span><small>{new Date(order.createdAt).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</small><ArrowUpLeft size={17} /></Link>)}</div>}</section>;
}
