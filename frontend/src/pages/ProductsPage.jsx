import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { getCategories, getProducts } from "../features/products/api";
import ProductGrid from "../features/products/ProductGrid";

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const category = params.get("category") || "";
  const sort = params.get("sort") || "-createdAt";
  const query = useQuery({ queryKey: ["products", { search: params.get("search") || "", category, sort }], queryFn: () => getProducts({ search: params.get("search") || "", category, sort }) });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const submitSearch = (event) => { event.preventDefault(); setParams((current) => { const next = new URLSearchParams(current); if (search.trim()) next.set("search", search.trim()); else next.delete("search"); return next; }); };
  return <section className="catalog section-wrap"><div className="catalog__intro"><span className="eyebrow">الكتالوج / ٠١</span><h1>كل حاجة<br /><em>في مكانها.</em></h1><p>اختيارات عملية بتفاصيل محسوبة، تلاقي بينها اللي يكمل يومك.</p></div><div className="catalog__tools"><form className="search-field" onSubmit={submitSearch}><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="بتدور على إيه؟" aria-label="ابحث عن منتج" /><button type="submit">بحث</button></form><label className="select-field"><SlidersHorizontal size={17} /><span className="sr-only">ترتيب المنتجات</span><select value={sort} onChange={(event) => setParams((current) => { const next = new URLSearchParams(current); next.set("sort", event.target.value); return next; })}><option value="-createdAt">الأحدث</option><option value="price">السعر: الأقل أولًا</option><option value="-price">السعر: الأعلى أولًا</option><option value="name">الاسم</option></select></label></div><div className="catalog__body"><aside className="filters"><span className="eyebrow">التصنيف</span><button className={!category ? "filter-link is-active" : "filter-link"} onClick={() => setParams((current) => { const next = new URLSearchParams(current); next.delete("category"); return next; })}>كل المنتجات <span>↖</span></button>{categories.data?.map((item, index) => <button key={item._id} className={category === item._id ? "filter-link is-active" : "filter-link"} onClick={() => setParams((current) => { const next = new URLSearchParams(current); next.set("category", item._id); return next; })}><span className="filter-index">{String(index + 1).padStart(2, "0")}</span>{item.name}</button>)}</aside><div className="catalog__results"><div className="results-label"><span>{query.data?.pagination?.total ?? "—"} نتيجة</span><span>مرتبة للاكتشاف</span></div>{query.isPending ? <div className="loading-line">بنرتب المنتجات…</div> : query.isError ? <div className="notice">حصلت مشكلة في تحميل المنتجات. راجع اتصال الـ API وحاول تاني.</div> : <ProductGrid products={query.data?.products || []} />}</div></div></section>;
}
