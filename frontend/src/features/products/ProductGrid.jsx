import ProductCard from "../../components/ProductCard";

export default function ProductGrid({ products = [] }) {
  if (!products.length) return <div className="empty-state"><span className="eyebrow">لسه بنرتب الرفوف</span><h2>مفيش منتجات هنا دلوقتي.</h2><p>جرّب تصنيف تاني أو ارجع بعد شوية.</p></div>;
  return <div className="product-grid">{products.map((product, index) => <ProductCard key={product._id} product={product} index={index} />)}</div>;
}
