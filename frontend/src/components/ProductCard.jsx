import { Link } from "react-router-dom";
import { ArrowUpLeft } from "lucide-react";
import { money } from "../utils/formatters";

export default function ProductCard({ product, index = 0 }) {
  const image = product.images?.[0];
  return (
    <article className={`product-card product-card--tone-${index % 4}`}>
      <Link className="product-card__image" to={`/products/${product._id}`} aria-label={`عرض ${product.name}`}>
        {image ? <img src={image} alt={product.name} loading="lazy" /> : <span className="image-placeholder" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}
        <span className="product-card__arrow"><ArrowUpLeft size={18} /></span>
      </Link>
      <div className="product-card__meta"><span>{product.category?.name || "اختيار الأسبوع"}</span><span>{product.stock > 0 ? "متاح" : "نفد"}</span></div>
      <div className="product-card__title"><h3>{product.name}</h3><strong>{money(product.price)}</strong></div>
    </article>
  );
}
