import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpLeft, MoveUpLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getCategories, getProducts } from "../features/products/api";
import ProductGrid from "../features/products/ProductGrid";

export default function HomePage() {
  const products = useQuery({ queryKey: ["products", "home"], queryFn: () => getProducts({ limit: "4", sort: "-createdAt" }) });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  return <>
    <section className="hero section-wrap">
      <div className="hero__copy"><span className="eyebrow"><i /> مساحة للاختيار الهادئ</span><h1>الأشياء<br />الكويسة <em>بتفضل.</em></h1><p>قطع مختارة بعناية، للاستخدام كل يوم ولوقت طويل. من غير دوشة، ومن غير زيادة.</p><Link className="button button--dark" to="/products">اكتشف المجموعة <MoveUpLeft size={17} /></Link></div>
      <div className="hero__art" aria-label="تكوين فني بألوان E-Shop" role="img"><div className="hero__sun" /><div className="hero__shape hero__shape--one" /><div className="hero__shape hero__shape--two" /><div className="hero__shape hero__shape--three" /><span className="hero__stamp">E-Shop<br /><small>اختيار ٠١</small></span><span className="hero__caption">أقل، لكن أحسن</span></div>
      <span className="hero__index">١ / ٠٣</span>
    </section>
    <section className="category-strip section-wrap"><div className="section-heading"><div><span className="eyebrow">على حسب مزاجك</span><h2>ابدأ من هنا</h2></div><Link className="text-link" to="/products">كل التصنيفات <ArrowUpLeft size={16} /></Link></div><div className="category-list">{categories.data?.map((category, index) => <Link to={`/products?category=${category._id}`} className={`category-chip category-chip--${index % 3}`} key={category._id}><span>{String(index + 1).padStart(2, "0")}</span>{category.name}<ArrowDownLeft size={15} /></Link>)}</div>{categories.isError && <p className="quiet">التصنيفات مش متاحة حاليًا.</p>}</section>
    <section className="featured section-wrap" id="featured"><div className="section-heading"><div><span className="eyebrow">اختيار E-Shop</span><h2>الجديد على الرف</h2></div><Link className="text-link" to="/products">شوف كل المنتجات <ArrowUpLeft size={16} /></Link></div>{products.isPending ? <div className="loading-line">بنجهز الاختيارات…</div> : products.isError ? <div className="notice">مش قادرين نوصل للمتجر حاليًا. تأكد إن الـ API شغال وجرب تاني.</div> : <ProductGrid products={products.data?.products || []} />}</section>
    <section className="manifesto section-wrap"><span className="manifesto__number">مبدأ ٠١</span><p>مش لازم تملك كتير.<br /><strong>اختار اللي يستاهل يفضل.</strong></p><Link to="/products" aria-label="تسوق الاختيارات"><ArrowUpLeft /></Link></section>
  </>;
}
