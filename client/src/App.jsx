import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { CustomerProvider } from './context/CustomerContext';
import { AdminProvider } from './context/AdminContext';
import { InstallProvider } from './context/InstallContext';
import { SaasAuthProvider } from './context/SaasAuthContext';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';

// Legacy Flagship NEXORA CAFE pages (100% preserved!)
import { LandingPage } from './pages/LandingPage';
import { RegisterPage } from './pages/RegisterPage';
import { SpinPage } from './pages/SpinPage';
import { ResultPage } from './pages/ResultPage';
import { CouponPage } from './pages/CouponPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { VerifyCouponPage } from './pages/VerifyCouponPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';

// New Multi-Tenant SaaS pages
import { SaasLandingPage } from './pages/saas/SaasLandingPage';
import { PricingPage } from './pages/saas/PricingPage';
import { FeaturesPage, AboutPage, ContactPage } from './pages/saas/InfoPages';
import {
  SaasLoginPage,
  SaasSignupPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  ActivateAccountPage,
} from './pages/saas/AuthPages';
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { CafeStorefrontPage } from './pages/cafe/CafeStorefrontPage';
import { CafeTenantSpinPage } from './pages/cafe/CafeTenantSpinPage';

export default function App() {
  return (
    <BrowserRouter>
      <CustomerProvider>
        <AdminProvider>
          <SaasAuthProvider>
            <InstallProvider>
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: '#1E130D',
                    color: '#FAF5ED',
                    border: '1px solid rgba(201,162,39,0.4)',
                    borderRadius: '999px',
                    fontSize: '13px',
                    padding: '10px 18px',
                  },
                  success: { iconTheme: { primary: '#D9B94E', secondary: '#1E130D' } },
                }}
              />
              <Routes>
                {/* Public NEXORA SaaS Platform (with 3D Hero) */}
                <Route path="/" element={<SaasLandingPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<SaasLoginPage />} />
                <Route path="/signup" element={<SaasSignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/activate-account" element={<ActivateAccountPage />} />

                {/* Super Admin Command Center */}
                <Route path="/super-admin/*" element={<SuperAdminDashboard />} />

                {/* Cafe Owner / Manager Dashboard */}
                <Route path="/dashboard/*" element={<OwnerDashboard />} />

                {/* Branded Multi-Tenant Cafe Storefront, Digital Menu & Spin */}
                <Route path="/cafe/:slug" element={<CafeStorefrontPage defaultTab="home" />} />
                <Route path="/cafe/:slug/menu" element={<CafeStorefrontPage defaultTab="menu" />} />
                <Route path="/cafe/:slug/spin" element={<CafeTenantSpinPage />} />
                <Route path="/cafe/:slug/coupon" element={<CafeTenantSpinPage />} />

                {/* Legacy Flagship NEXORA CAFE QR Loyalty Routes (100% preserved) */}
                <Route path="/welcome" element={<LandingPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/spin" element={<SpinPage />} />
                <Route path="/result" element={<ResultPage />} />
                <Route path="/coupon/:code" element={<CouponPage />} />
                <Route path="/coupon" element={<CouponPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />

                {/* Protected Legacy Staff & Admin Pages */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedAdminRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/verify"
                  element={
                    <ProtectedAdminRoute>
                      <VerifyCouponPage />
                    </ProtectedAdminRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </InstallProvider>
          </SaasAuthProvider>
        </AdminProvider>
      </CustomerProvider>
    </BrowserRouter>
  );
}
