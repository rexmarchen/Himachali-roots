import { Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from '@/components/PublicLayout';
import { RequireAdmin, RequireSellerAccount } from '@/components/guards';
import { trackPageView } from '@/lib/analytics';
import { lazyRoute } from '@/lib/lazyRoute';

const HomePage = lazyRoute(() => import('@/pages/HomePage'), (m) => m.HomePage);
const ShopPage = lazyRoute(() => import('@/pages/ShopPage'), (m) => m.ShopPage);
const ProductPage = lazyRoute(() => import('@/pages/ProductPage'), (m) => m.ProductPage);
const OfferPage = lazyRoute(() => import('@/pages/OfferPage'), (m) => m.OfferPage);
const CartPage = lazyRoute(() => import('@/pages/CartPage'), (m) => m.CartPage);
const CheckoutPage = lazyRoute(() => import('@/pages/CheckoutPage'), (m) => m.CheckoutPage);

const LoginPage = lazyRoute(() => import('@/pages/AuthPages'), (m) => m.LoginPage);
const RegisterPage = lazyRoute(() => import('@/pages/AuthPages'), (m) => m.RegisterPage);
const ForgotPasswordPage = lazyRoute(() => import('@/pages/AuthPages'), (m) => m.ForgotPasswordPage);
const ResetPasswordPage = lazyRoute(() => import('@/pages/AuthPages'), (m) => m.ResetPasswordPage);
const VerifyEmailPage = lazyRoute(() => import('@/pages/AuthPages'), (m) => m.VerifyEmailPage);

const MakersPage = lazyRoute(() => import('@/pages/MakersPage'), (m) => m.MakersPage);
const MakerDetailPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.MakerDetailPage);
const BlogIndexPage = lazyRoute(() => import('@/pages/BlogPage'), (m) => m.BlogIndexPage);
const BlogPostDetailPage = lazyRoute(() => import('@/pages/BlogPage'), (m) => m.BlogPostDetailPage);
const RegionHubPage = lazyRoute(() => import('@/pages/HimalayanHubPages'), (m) => m.RegionHubPage);
const CraftHubPage = lazyRoute(() => import('@/pages/HimalayanHubPages'), (m) => m.CraftHubPage);
const RegionCraftComboPage = lazyRoute(() => import('@/pages/HimalayanHubPages'), (m) => m.RegionCraftComboPage);
const GiTaggedHubPage = lazyRoute(() => import('@/pages/HimalayanHubPages'), (m) => m.GiTaggedHubPage);
const HimalayanPillarPage = lazyRoute(() => import('@/pages/HimalayanHubPages'), (m) => m.HimalayanPillarPage);
const GiftsIndexPage = lazyRoute(() => import('@/pages/IntentHubPages'), (m) => m.GiftsIndexPage);
const IntentHubDetailPage = lazyRoute(() => import('@/pages/IntentHubPages'), (m) => m.IntentHubDetailPage);
const OffersHubPage = lazyRoute(() => import('@/pages/IntentHubPages'), (m) => m.OffersHubPage);
const BulkOrdersPage = lazyRoute(() => import('@/pages/IntentHubPages'), (m) => m.BulkOrdersPage);
const AboutPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.AboutPage);
const SourcingPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.SourcingPage);
const FaqPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.FaqPage);
const ContactPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.ContactPage);
const CreditsPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.CreditsPage);
const PolicyPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.PolicyPage);
const SellPage = lazyRoute(() => import('@/pages/BecomeAMakerPage'), (m) => m.BecomeAMakerPage);
const NotFoundPage = lazyRoute(() => import('@/pages/PublicPages'), (m) => m.NotFoundPage);

const AccountLayout = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.AccountLayout);
const AccountOverviewPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.AccountOverviewPage);
const OrdersPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.OrdersPage);
const TrackOrdersPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.TrackOrdersPage);
const OrderDetailPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.OrderDetailPage);
const ReturnsRefundsPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.ReturnsRefundsPage);
const AddressesPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.AddressesPage);
const WishlistPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.WishlistPage);
const RecentlyViewedPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.RecentlyViewedPage);
const CouponsOffersPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.CouponsOffersPage);
const PaymentsPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.PaymentsPage);
const SecurityPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.SecurityPage);
const NotificationsPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.NotificationsPage);
const ProfilePage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.ProfilePage);
const SupportPage = lazyRoute(() => import('@/pages/AccountPages'), (m) => m.SupportPage);

const SellerLayout = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerLayout);
const SellerDashboardPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerDashboardPage);
const SellerProductsPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerProductsPage);
const SellerProductEditorPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerProductEditorPage);
const SellerOrdersPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerOrdersPage);
const SellerOrderDetailPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerOrderDetailPage);
const SellerEarningsPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerEarningsPage);
const SellerRequestsPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerRequestsPage);
const SellerProfilePage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerProfilePage);
const SellerApplicationPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerApplicationPage);
const SellerInventoryPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerInventoryPage);
const SellerNotificationsPage = lazyRoute(() => import('@/pages/SellerPages'), (m) => m.SellerNotificationsPage);
const SellerShippingPage = lazyRoute(() => import('@/pages/SellerShippingPage'), (m) => m.SellerShippingPage);

const AdminLayout = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminLayout);
const AdminShippingPage = lazyRoute(() => import('@/pages/AdminShippingPage'), (m) => m.AdminShippingPage);
const AdminOverviewPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminOverviewPage);
const AdminSellersPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminSellersPage);
const AdminSellerDetailPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminSellerDetailPage);
const AdminProductsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminProductsPage);
const AdminProductDetailPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminProductDetailPage);
const AdminCategoriesPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminCategoriesPage);
const AdminOrdersPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminOrdersPage);
const AdminOrderDetailPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminOrderDetailPage);
const AdminPaymentsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminPaymentsPage);
const AdminRefundsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminRefundsPage);
const AdminReturnsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminReturnsPage);
const AdminCancellationsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminCancellationsPage);
const AdminCommissionsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminCommissionsPage);
const AdminSettlementsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminSettlementsPage);
const AdminCustomersPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminCustomersPage);
const AdminReviewsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminReviewsPage);
const AdminContentPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminContentPage);
const AdminBlogSeoPage = lazyRoute(() => import('@/pages/AdminBlogSeoPage'), (m) => m.AdminBlogSeoPage);
const AdminCouponsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminCouponsPage);
const AdminCampaignsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminCampaignsPage);
const AdminSupportPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminSupportPage);
const AdminAuditPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminAuditPage);
const AdminSettingsPage = lazyRoute(() => import('@/pages/AdminPages'), (m) => m.AdminSettingsPage);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F7F3EB] px-6 py-24 text-center">
      <div>
        <p className="font-serif text-2xl text-[#243D32]">Gathering the page…</p>
        <p className="mt-2 text-sm text-[#6B6F68]">A moment while we bring this section in.</p>
      </div>
    </div>
  );
}

function AnalyticsTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    trackPageView(`${pathname}${search}`);
  }, [pathname, search]);
  return null;
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <AnalyticsTracker />
      <Routes>
        <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="category/:slug" element={<ShopPage />} />
        <Route path="categories/:slug" element={<ShopPage />} />
        <Route path="shop/:slug" element={<ProductPage />} />
        <Route path="offers" element={<OffersHubPage />} />
        <Route path="offers/:slug" element={<OfferPage />} />
        <Route path="gifts" element={<GiftsIndexPage />} />
        <Route path="gifts/for/:slug" element={<IntentHubDetailPage kind="gifts-for" />} />
        <Route path="gifts/:slug" element={<IntentHubDetailPage kind="gifts" />} />
        <Route path="collections/:slug" element={<IntentHubDetailPage kind="collections" />} />
        <Route path="himachali-gifts/:city" element={<IntentHubDetailPage kind="cities" />} />
        <Route path="bulk-orders" element={<BulkOrdersPage />} />
        <Route path="custom-order" element={<Navigate to="/bulk-orders" replace />} />
        <Route path="products/:slug" element={<ProductPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="makers" element={<MakersPage />} />
        <Route path="makers/:slug" element={<MakerDetailPage />} />
        <Route path="sellers/:slug" element={<MakerDetailPage />} />
        <Route path="blog" element={<BlogIndexPage />} />
        <Route path="blog/:slug" element={<BlogPostDetailPage />} />
        <Route path="guides" element={<BlogIndexPage />} />
        <Route path="guides/:slug" element={<BlogPostDetailPage />} />
        <Route path="himalayan-handmade-products" element={<HimalayanPillarPage />} />
        <Route path="gi-tagged" element={<GiTaggedHubPage />} />
        <Route path="regions/:region" element={<RegionHubPage />} />
        <Route path="regions/:region/:subject" element={<RegionCraftComboPage />} />
        <Route path="crafts/:craft" element={<CraftHubPage />} />
        <Route path="journal" element={<Navigate to="/blog" replace />} />
        <Route path="blogs" element={<Navigate to="/blog" replace />} />
        <Route path="blogs/:slug" element={<Navigate to="/blog" replace />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="sourcing" element={<SourcingPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="credits" element={<CreditsPage />} />
        <Route path="policies/:key" element={<PolicyPage />} />
        <Route path="sell" element={<SellPage />} />
        <Route path="become-a-maker" element={<SellPage />} />

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />

        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="account" element={<AccountLayout />}>
          <Route index element={<AccountOverviewPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:orderNumber" element={<OrderDetailPage />} />
          <Route path="track" element={<TrackOrdersPage />} />
          <Route path="returns" element={<ReturnsRefundsPage />} />
          <Route path="requests" element={<ReturnsRefundsPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="recently-viewed" element={<RecentlyViewedPage />} />
          <Route path="coupons" element={<CouponsOffersPage />} />
          <Route path="addresses" element={<AddressesPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="security" element={<SecurityPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="support" element={<SupportPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<RequireSellerAccount />}>
          <Route path="seller" element={<SellerLayout />}>
            <Route index element={<SellerDashboardPage />} />
            <Route path="application" element={<SellerApplicationPage />} />
            <Route path="inventory" element={<SellerInventoryPage />} />
            <Route path="notifications" element={<SellerNotificationsPage />} />
            <Route path="products" element={<SellerProductsPage />} />
            <Route path="products/new" element={<SellerProductEditorPage />} />
            <Route path="products/:id/edit" element={<SellerProductEditorPage />} />
            <Route path="orders" element={<SellerOrdersPage />} />
            <Route path="orders/:id" element={<SellerOrderDetailPage />} />
            <Route path="earnings" element={<SellerEarningsPage />} />
            <Route path="requests" element={<SellerRequestsPage />} />
            <Route path="profile" element={<SellerProfilePage />} />
            <Route path="analytics" element={<SellerDashboardPage />} />
            <Route path="shipping" element={<SellerShippingPage />} />
          </Route>
        </Route>

        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="sellers" element={<AdminSellersPage />} />
            <Route path="sellers/:id" element={<AdminSellerDetailPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/:id" element={<AdminProductDetailPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:orderNumber" element={<AdminOrderDetailPage />} />
            <Route path="shipping" element={<AdminShippingPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="refunds" element={<AdminRefundsPage />} />
            <Route path="returns" element={<AdminReturnsPage />} />
            <Route path="cancellations" element={<AdminCancellationsPage />} />
            <Route path="commissions" element={<AdminCommissionsPage />} />
            <Route path="settlements" element={<AdminSettlementsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="content" element={<AdminContentPage />} />
            <Route path="blog" element={<AdminBlogSeoPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="campaigns" element={<AdminCampaignsPage />} />
            <Route path="support" element={<AdminSupportPage />} />
            <Route path="audit" element={<AdminAuditPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
