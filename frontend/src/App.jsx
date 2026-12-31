import { useEffect } from "react";
import { createBrowserRouter, RouterProvider, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SiteLayout from "./components/SiteLayout";
import { AuthProvider } from "./features/auth/AuthProvider";
import HomePage from "./pages/HomePage";
import ProductsPage from "./pages/ProductsPage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import AuthPage from "./pages/AuthPage";
import AccountPage from "./pages/AccountPage";
import OrdersPage from "./pages/OrdersPage";
import ProfilePage from "./pages/ProfilePage";
import AdminLayout from "./components/AdminLayout";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import PasswordPage from "./pages/PasswordPage";
import OrderDetailPage from "./pages/OrderDetailPage";

function ScrollReset() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

function RouteError() {
  return <section className="section-wrap page-state"><span className="eyebrow">حصلت مشكلة غير متوقعة</span><h1>نرجع خطوة<br /><em>ونجرب تاني.</em></h1><p>الصفحة ما قدرتش تفتح بالشكل المطلوب.</p><a className="button button--dark" href="/">العودة للرئيسية</a></section>;
}

function NotFound() {
  return <section className="section-wrap page-state"><span className="eyebrow">مشوار جانبي / ٤٠٤</span><h1>الصفحة دي<br /><em>مش على الرف.</em></h1><a className="text-link" href="/">ارجع للرئيسية ↖</a></section>;
}

const router = createBrowserRouter([
  { element: <><ScrollReset /><SiteLayout /></>, errorElement: <RouteError />, children: [
    { path: "/", element: <HomePage /> },
    { path: "/products", element: <ProductsPage /> },
    { path: "/products/:productId", element: <ProductPage /> },
    { path: "/cart", element: <CartPage /> },
    { path: "/login", element: <AuthPage /> },
    { path: "/register", element: <AuthPage mode="register" /> },
    { path: "/account", element: <AccountPage /> },
    { path: "/orders", element: <OrdersPage /> },
    { path: "/orders/:orderId", element: <OrderDetailPage /> },
    { path: "/profile", element: <ProfilePage /> },
    { path: "/forgot-password", element: <PasswordPage /> },
    { path: "/reset-password/:userId/:token", element: <PasswordPage reset /> },
    { path: "/verify-email/:userId/:token", element: <VerifyEmailPage /> },
    { path: "*", element: <NotFound /> },
  ] },
  { path: "/admin", element: <><ScrollReset /><AdminLayout /></>, errorElement: <RouteError /> },
]);

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } });

export default function App() {
  return <QueryClientProvider client={queryClient}><AuthProvider><RouterProvider router={router} /></AuthProvider></QueryClientProvider>;
}
