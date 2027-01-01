import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { CustomerProvider } from './context/CustomerContext';
import { AdminProvider } from './context/AdminContext';
import { InstallProvider } from './context/InstallContext';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';
import { LandingPage } from './pages/LandingPage';
import { RegisterPage } from './pages/RegisterPage';
import { SpinPage } from './pages/SpinPage';
import { ResultPage } from './pages/ResultPage';
import { CouponPage } from './pages/CouponPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { VerifyCouponPage } from './pages/VerifyCouponPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';

export default function App() {
  return (
    <BrowserRouter>
      <CustomerProvider>
        <AdminProvider>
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
            {/* 9 Required Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/spin" element={<SpinPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/coupon/:code" element={<CouponPage />} />
            <Route path="/coupon" element={<CouponPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />

            {/* Protected Staff & Admin Pages */}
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
        </AdminProvider>
      </CustomerProvider>
    </BrowserRouter>
  );
}
