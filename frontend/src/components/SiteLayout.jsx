import { Link, NavLink, Outlet } from "react-router-dom";
import { ArrowUpLeft, Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/authContext";
import { assetUrl } from "../lib/api";

export default function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : "/products");
    setMenuOpen(false);
  };
  return <>
    <div className="announcement"><span>توصيل مجاني للطلبات فوق ١٬٥٠٠ جنيه</span><ArrowUpLeft size={14} /><span className="announcement__help">اختيارات يومية · خدمة عملاء على واتساب</span></div>
    <header className="site-header">
      <div className="site-header__main">
        <button className="icon-button mobile-menu" aria-label="فتح القائمة" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Menu /></button>
        <Link to="/" className="wordmark" aria-label="E-Shop، الرئيسية"><span>E-Shop</span><small>اختيارات تستاهل</small></Link>
        <form className="header-search" onSubmit={submitSearch} role="search"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن منتج أو تصنيف" aria-label="ابحث عن منتج أو تصنيف" /><button type="submit" aria-label="بحث"><Search size={20} /></button></form>
        <div className="header-actions">
          <Link className="account-link" to={user ? "/account" : "/login"}>{user?.image ? <img className="header-avatar" src={assetUrl(user.image)} alt="" /> : <UserRound />}<span>{user ? `أهلًا ${user.first_name}` : "حسابي"}</span></Link>
          <Link className="bag-link" to="/cart" aria-label="السلة"><ShoppingBag /><span>السلة</span></Link>
        </div>
      </div>
      <nav className={menuOpen ? "main-nav main-nav--open" : "main-nav"} aria-label="القائمة الرئيسية"><NavLink to="/products" onClick={() => setMenuOpen(false)}>كل المنتجات</NavLink><a href="/#about" onClick={() => setMenuOpen(false)}>عن E-Shop</a><a href="/#featured" onClick={() => setMenuOpen(false)}>اختياراتنا</a></nav>
    </header>
    <main><Outlet /></main>
    <footer className="site-footer" id="about"><Link to="/" className="wordmark"><span>E-Shop</span><small>أشياء تستحق مكانها</small></Link><p>اختيارات قليلة، تفاصيل تعيش طويلًا.</p><span>© E-Shop ٢٠٢٦</span></footer>
  </>;
}
