import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../features/auth/authContext";
import { money } from "../utils/formatters";
import ProductImageUploader from "../components/ProductImageUploader";

const tabs = ["المنتجات", "التصنيفات", "الطلبات", "المستخدمون"];
const orderLabels = { pending: "قيد المراجعة", confirmed: "تم التأكيد", processing: "قيد التجهيز", shipped: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي" };
const transitions = { pending: ["confirmed", "cancelled"], confirmed: ["processing", "cancelled"], processing: ["shipped", "cancelled"], shipped: ["delivered"], delivered: [], cancelled: [] };

export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("المنتجات");
  const [message, setMessage] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [images, setImages] = useState([]);
  const [imagesUploading, setImagesUploading] = useState(false);
  const [editingImages, setEditingImages] = useState(null);
  const [editingImagesId, setEditingImagesId] = useState(null);
  const [editingImagesUploading, setEditingImagesUploading] = useState(false);
  const client = useQueryClient();
  const routes = { المنتجات: "/admins/products?limit=100", التصنيفات: "/admins/categories?limit=100", الطلبات: "/admins/orders?limit=100", المستخدمون: "/admins/getAllUser?limit=100" };
  const keys = { المنتجات: "products", التصنيفات: "categories", الطلبات: "orders", المستخدمون: "users" };
  const query = useQuery({ queryKey: ["admin", tab], queryFn: async () => (await api.get(routes[tab])).data[keys[tab]], enabled: user?.role === "Admin" });
  const categories = useQuery({ queryKey: ["admin", "category-options"], queryFn: async () => (await api.get("/admins/categories?isActive=true&limit=100")).data.categories, enabled: Boolean(user?.role === "Admin" && tab === "المنتجات") });
  const refresh = () => client.invalidateQueries({ queryKey: ["admin"] });
  const run = async (task) => { setMessage(""); try { await task(); setMessage("تم حفظ التغيير."); await refresh(); return true; } catch (error) { setMessage(error.message); return false; } };
  const create = async (event) => {
    event.preventDefault(); const formElement = event.currentTarget; const data = new FormData(formElement);
    const saved = tab === "التصنيفات"
      ? await run(() => api.post("/categories", { name: data.get("name"), description: data.get("description") }))
      : await run(() => api.post("/products", { name: data.get("name"), description: data.get("description"), price: Number(data.get("price")), category: data.get("category"), stock: Number(data.get("stock")), images }));
    if (saved) { formElement.reset(); setImages([]); setFormOpen(false); }
  };
  const toggleCategory = (category) => run(() => api.patch(`/categories/${category._id}`, { isActive: !category.isActive }));
  const toggleProduct = (product) => run(() => product.isActive ? api.delete(`/products/${product._id}`) : api.patch(`/products/${product._id}`, { isActive: true }));
  const saveProductImages = async (product) => {
    const saved = await run(() => api.patch(`/products/${product._id}`, { images: editingImages || [] }));
    if (saved) { setEditingImages(null); setEditingImagesId(null); }
  };
  const updateOrder = (order, orderStatus) => run(() => api.patch(`/admins/orders/${order._id}/status`, { orderStatus }));
  const toggleUser = (person) => run(() => api.patch(`/admins/users/${person._id}/status`, { accountStatus: person.accountStatus === "Active" ? "inActive" : "Active" }));
  return <section className="admin-page section-wrap"><span className="eyebrow">E-Shop / مساحة الإدارة</span><div className="admin-heading"><h1>ترتيب <em>المشهد.</em></h1><span>أهلًا، {user.first_name}</span></div><nav className="admin-tabs" aria-label="أقسام الإدارة">{tabs.map((item) => <button key={item} className={tab === item ? "is-active" : ""} onClick={() => { setTab(item); setFormOpen(false); setMessage(""); setImages([]); setEditingImages(null); setEditingImagesId(null); }}>{item}</button>)}</nav><div className="admin-toolbar"><span className="eyebrow">{query.data?.length ?? "—"} سجل</span>{(tab === "المنتجات" || tab === "التصنيفات") && <button className="button button--dark" onClick={() => { setFormOpen(!formOpen); if (formOpen) setImages([]); }}>{formOpen ? "إغلاق" : `إضافة ${tab === "المنتجات" ? "منتج" : "تصنيف"}`}</button>}</div>{formOpen && <form className="admin-create" onSubmit={create} aria-busy={imagesUploading}><label>الاسم<input name="name" minLength={3} maxLength={32} required /></label><label>الوصف<textarea name="description" minLength={1} required /></label>{tab === "المنتجات" && <><label>السعر<input name="price" type="number" min="0" step="0.01" required /></label><label>المخزون<input name="stock" type="number" min="0" step="1" required /></label><label>التصنيف<select name="category" required>{categories.data?.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label><ProductImageUploader images={images} onChange={setImages} disabled={imagesUploading} onBusyChange={setImagesUploading} /></>}<button className="button button--dark" disabled={imagesUploading}>{imagesUploading ? "جاري رفع الصور…" : "حفظ"}</button></form>}{message && <p className="inline-message" role="status">{message}</p>}{query.isPending ? <p className="loading-line">بنحمّل البيانات…</p> : query.isError ? <p className="notice">حصلت مشكلة في تحميل القسم ده.</p> : <div className="admin-table">{tab === "المنتجات" && (query.data || []).map((item) => <article className="admin-product-row" key={item._id}><div className="admin-product-main"><span className="eyebrow">{item.category?.name || "بدون تصنيف"}</span><h2>{item.name}</h2><small>مخزون {item.stock} · {money(item.price)}</small></div><div className="admin-product-actions"><button className="table-action" onClick={() => { if (editingImagesId === item._id) { setEditingImages(null); setEditingImagesId(null); } else { setEditingImages([...(item.images || [])]); setEditingImagesId(item._id); } }}>{editingImagesId === item._id ? "إغلاق الصور" : "تعديل الصور"}</button><button className="table-action" onClick={() => toggleProduct(item)}>{item.isActive ? "إيقاف العرض" : "إعادة العرض"}</button></div>{editingImagesId === item._id && <div className="admin-product-editor"><ProductImageUploader images={editingImages || []} onChange={setEditingImages} disabled={editingImagesUploading} onBusyChange={setEditingImagesUploading} /><button className="button button--dark" onClick={() => saveProductImages(item)} disabled={editingImagesUploading}>{editingImagesUploading ? "جاري رفع الصور…" : "حفظ صور المنتج"}</button></div>}</article>)}{tab === "التصنيفات" && (query.data || []).map((item) => <article key={item._id}><div><span className="eyebrow">{item.isActive ? "نشط" : "متوقف"}</span><h2>{item.name}</h2><small>{item.description}</small></div><button className="table-action" onClick={() => toggleCategory(item)}>{item.isActive ? "تعطيل" : "تفعيل"}</button></article>)}{tab === "الطلبات" && (query.data || []).map((item) => <article key={item._id}><div><span className="eyebrow">طلب / {item._id.slice(-7)}</span><h2>{money(item.total)}</h2><small>{item.shippingAddress}</small></div><label className="admin-select"><span className="sr-only">حالة الطلب</span><select value={item.orderStatus} onChange={(event) => updateOrder(item, event.target.value)}>{[item.orderStatus, ...transitions[item.orderStatus]].map((status) => <option key={status} value={status}>{orderLabels[status]}</option>)}</select></label></article>)}{tab === "المستخدمون" && (query.data || []).map((item) => <article key={item._id}><div><span className="eyebrow">{item.role} · {item.accountStatus}</span><h2>{item.first_name} {item.last_name}</h2><small>{item.email}</small></div><button className="table-action" disabled={item.role === "Admin"} onClick={() => toggleUser(item)}>{item.accountStatus === "Active" ? "تعطيل الحساب" : "تفعيل الحساب"}</button></article>)}</div>}</section>;
}
