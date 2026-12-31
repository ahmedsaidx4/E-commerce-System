import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpLeft, Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";
import { money } from "../utils/formatters";
import EmailVerificationNotice from "../components/EmailVerificationNotice";

export default function CartPage() {
  const { user, ready, refreshUser } = useAuth();
  const client = useQueryClient();
  const [message, setMessage] = useState("");
  const [address, setAddress] = useState("");
  const [orderDone, setOrderDone] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const cart = useQuery({ queryKey: ["cart"], queryFn: async () => (await api.get("/cart")).data.cart, enabled: Boolean(user) });
  const changeItem = async (item, quantity) => {
    setMessage("");
    try {
      if (quantity < 1) await api.delete(`/cart/items/${item.product._id}`);
      else await api.patch(`/cart/items/${item.product._id}`, { quantity });
      await client.invalidateQueries({ queryKey: ["cart"] });
    } catch (error) { setMessage(error.message); }
  };
  const checkout = async (event) => {
    event.preventDefault(); setMessage("");
    try {
      const currentUser = await refreshUser();
      if (!currentUser.emailVerificationStatus) {
        setMessage("قبل ما نكمل الطلب، افتح رسالة التفعيل اللي بعتها لك أو اطلب إرسالها مرة تانية هنا.");
        return;
      }
      const result = await api.post("/orders/checkout", { shippingAddress: address });
      setCompletedOrder(result.data.order); setOrderDone(true); await client.invalidateQueries({ queryKey: ["cart"] });
    } catch (error) {
      if (error.code === "EMAIL_NOT_VERIFIED") await refreshUser().catch(() => {});
      setMessage(error.code === "EMAIL_NOT_VERIFIED" ? "فعّل بريدك الإلكتروني من رسالة التفعيل قبل إتمام الطلب." : error.message);
    }
  };

  if (!ready) return <section className="section-wrap page-state">بنتأكد من حسابك…</section>;
  if (!user) return <section className="section-wrap cart-empty"><span className="eyebrow">السلة / ٠١</span><h1>حاجتك لسه<br /><em>مستنياك.</em></h1><p>سجّل دخولك عشان تشوف اختياراتك وتكمل الطلب.</p><Link className="button button--dark" to="/login">تسجيل الدخول <ArrowUpLeft /></Link></section>;
  if (orderDone) return <section className="section-wrap cart-empty"><span className="eyebrow">تم استلام طلبك / {completedOrder?._id?.slice(-7).toUpperCase()}</span><h1>اختيار موفق.</h1><p>طلبك اتسجل بإجمالي {money(completedOrder?.total)} شامل شحن {money(completedOrder?.shippingFee)} وضريبة {money(completedOrder?.tax)}. تقدر تتابع حالته من حسابك.</p><div className="confirmation-actions"><Link className="button button--dark" to="/orders">تابع طلباتك <ArrowUpLeft /></Link><Link className="text-link" to="/products">ارجع للكتالوج</Link></div></section>;
  if (cart.isPending) return <section className="section-wrap page-state">بنفتح سلتك…</section>;
  if (cart.isError) return <section className="section-wrap page-state"><h1>مش قادرين نفتح السلة</h1><p>جرّب تاني أو سجّل دخولك من جديد.</p></section>;
  const items = cart.data?.items || [];
  return <section className="cart-page section-wrap"><div className="cart-heading"><div><span className="eyebrow">مساحة اختياراتك / ٠١</span><h1>السلة <em>بتاعتك.</em></h1></div><Link to="/products" className="text-link">كمل اكتشاف <ArrowUpLeft size={16} /></Link></div><EmailVerificationNotice />
    {!items.length ? <div className="empty-state"><span className="eyebrow">فاضية بس جاهزة</span><h2>لسه مفيش حاجة هنا.</h2><Link className="text-link" to="/products">ابدأ من الكتالوج ↖</Link></div> : <div className="cart-layout"><div className="cart-lines">{items.map((item) => <article className="cart-line" key={item.product._id}><div className="cart-line__image">{item.product.images?.[0] ? <img src={item.product.images[0]} alt="" /> : <span>E-Shop</span>}</div><div className="cart-line__details"><span className="eyebrow">قطعة مختارة</span><h2>{item.product.name}</h2><span>{money(item.price)} للقطعة</span><div className="cart-quantity"><button aria-label="تقليل الكمية" onClick={() => changeItem(item, item.quantity - 1)}><Minus size={15} /></button><span>{item.quantity}</span><button aria-label="زيادة الكمية" disabled={item.quantity >= item.product.stock} onClick={() => changeItem(item, item.quantity + 1)}><Plus size={15} /></button><button className="remove-item" aria-label={`حذف ${item.product.name}`} onClick={() => changeItem(item, 0)}><Trash2 size={15} /></button></div></div><strong className="cart-line__total">{money(item.subtotal)}</strong></article>)}</div><aside className="order-summary"><span className="eyebrow">ملخص الطلب</span><div className="summary-row"><span>القطع</span><span>{cart.data.itemCount}</span></div><div className="summary-row"><span>المجموع الفرعي</span><span>{money(cart.data.subtotal)}</span></div><div className="summary-row summary-row--total"><span>الإجمالي قبل الشحن</span><strong>{money(cart.data.subtotal)}</strong></div><form onSubmit={checkout}><label htmlFor="shipping-address">عنوان التوصيل</label><textarea id="shipping-address" minLength={10} maxLength={300} required value={address} onChange={(event) => setAddress(event.target.value)} placeholder="المحافظة، المنطقة، الشارع، رقم العمارة…" /><button className="button button--dark button--wide">تأكيد الطلب <ArrowUpLeft size={17} /></button></form>{message && <p className="inline-message" role="alert">{message}</p>}<p className="summary-footnote">الدفع عند الاستلام مش مفعّل من الـ Backend حاليًا؛ إنشاء الطلب يسجله بحالة دفع معلّقة.</p></aside></div>}
  </section>;
}
