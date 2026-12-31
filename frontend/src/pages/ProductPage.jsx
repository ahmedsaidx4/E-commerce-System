import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { getProduct } from "../features/products/api";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";
import { money } from "../utils/formatters";
import ProductImageGallery from "../components/ProductImageGallery";

export default function ProductPage() {
  const { productId } = useParams();
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, ready } = useAuth();
  const query = useQuery({ queryKey: ["product", productId], queryFn: () => getProduct(productId) });
  if (query.isPending) return <section className="section-wrap page-state">بنفتح تفاصيل القطعة…</section>;
  if (query.isError) return <section className="section-wrap page-state"><h1>مش لاقيين المنتج</h1><Link className="text-link" to="/products">ارجع للكتالوج ↖</Link></section>;
  const product = query.data;
  const addToCart = async () => {
    if (!ready) return setMessage("بنتأكد من حسابك، جرّب كمان لحظة.");
    if (!user) return setMessage("سجّل دخولك الأول عشان تضيف للسلة.");
    setBusy(true); setMessage("");
    try { await api.post("/cart/items", { product: product._id, quantity }); setMessage("اتضاف للسلة. القطعة بقت مستنياك هناك."); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  return <section className="product-detail section-wrap"><ProductImageGallery images={product.images} productName={product.name} sku={product.sku} /><div className="product-detail__info"><Link to="/products" className="eyebrow">الكتالوج / رجوع</Link><span className="stock-note">{product.stock > 0 ? "● متاح للشحن" : "● غير متاح حاليًا"}</span><h1>{product.name}</h1><p className="product-detail__description">{product.description}</p><div className="detail-price"><strong>{money(product.price)}</strong>{product.compareAtPrice > product.price && <del>{money(product.compareAtPrice)}</del>}</div><div className="quantity-row"><span>الكمية</span><div className="quantity-control"><button aria-label="تقليل الكمية" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={16} /></button><span>{quantity}</span><button aria-label="زيادة الكمية" disabled={quantity >= product.stock} onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}><Plus size={16} /></button></div><span className="stock-count">متبقي {product.stock}</span></div><button className="button button--dark button--wide" disabled={!product.stock || busy || !ready} onClick={addToCart}>{busy ? "لحظة واحدة…" : "ضيف للسلة"}<ArrowUpRight size={17} /></button>{message && <p className="inline-message" role="status">{message} {message.includes("سجّل") && <Link to="/login">تسجيل الدخول ↖</Link>}</p>}<div className="detail-note"><span>معلومة صغيرة</span><p>هنحتفظ بتفاصيل القطعة وسعرها الحالي في سلتك، وتأكيد المخزون بيتم وقت إتمام الطلب.</p></div></div></section>;
}
