import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpLeft } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";
import { money } from "../utils/formatters";

const labels = { pending: "قيد المراجعة", confirmed: "تم التأكيد", processing: "قيد التجهيز", shipped: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي" };

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { user, ready } = useAuth();
  const query = useQuery({ queryKey: ["order", orderId], queryFn: async () => (await api.get(`/orders/${orderId}`)).data.order, enabled: Boolean(ready && user) });
  if (!ready) return <section className="section-wrap page-state">بنتأكد من حسابك…</section>;
  if (!user) return <Navigate to="/login" replace />;
  if (query.isPending) return <section className="section-wrap page-state">بنفتح تفاصيل الطلب…</section>;
  if (query.isError) return <section className="section-wrap page-state"><h1>مش قادرين نعرض الطلب.</h1><Link to="/orders" className="text-link">ارجع لطلباتك ↖</Link></section>;
  const order = query.data;
  return <section className="order-detail section-wrap"><Link to="/orders" className="eyebrow">حسابك / كل الطلبات ↖</Link><div className="order-detail__heading"><div><span className="eyebrow">طلب / {order._id.slice(-7).toUpperCase()}</span><h1>تفاصيل <em>طلبك.</em></h1></div><span className={`order-status order-status--${order.orderStatus}`}>{labels[order.orderStatus] || order.orderStatus}</span></div><div className="order-detail__layout"><div className="order-detail__items">{order.items.map((item, index) => <article key={`${item.product}-${index}`}><div className="order-detail__number">{String(index + 1).padStart(2, "0")}</div><div><h2>{item.name}</h2><small>الكمية {item.quantity} · {money(item.price)} للقطعة</small></div><strong>{money(item.subtotal)}</strong></article>)}</div><aside className="order-summary"><span className="eyebrow">ملخص الحساب</span><div className="summary-row"><span>المجموع الفرعي</span><span>{money(order.subtotal)}</span></div><div className="summary-row"><span>الشحن</span><span>{money(order.shippingFee)}</span></div><div className="summary-row"><span>الضريبة</span><span>{money(order.tax)}</span></div><div className="summary-row summary-row--total"><span>الإجمالي</span><strong>{money(order.total)}</strong></div><div className="detail-note"><span>عنوان التوصيل</span><p>{order.shippingAddress}</p></div><p className="summary-footnote">حالة الدفع: {order.paymentStatus === "pending" ? "معلّق" : order.paymentStatus}</p></aside></div><Link className="button button--dark" to="/products">ارجع للمتجر <ArrowUpLeft /></Link></section>;
}
