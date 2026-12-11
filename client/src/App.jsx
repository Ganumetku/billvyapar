import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Footer from './components/Footer';
import WhatsAppSupportWidget from './components/WhatsAppSupportWidget';
import { parseAuthRedirectError } from './utils/authRecovery';

// Public SEO Landing Pages (Eagerly imported for instant navigation & SSR)
import Landing from './pages/Landing';
import GstBillKaiseBanaye from './pages/GstBillKaiseBanaye';
import VyaparAlternativeFree from './pages/VyaparAlternativeFree';
import GstInvoiceFormat from './pages/GstInvoiceFormat';
import FreeBillingSoftwareForShop from './pages/FreeBillingSoftwareForShop';
import InvoiceTemplates from './pages/InvoiceTemplates';
import HandwrittenGstBillFormat from './pages/HandwrittenGstBillFormat';
import GstCalculator from './pages/GstCalculator';
import HsnCodeFinder from './pages/HsnCodeFinder';
import HsnChapterPage from './pages/HsnChapterPage';
import SacCodeListPage from './pages/SacCodeListPage';
import About from './pages/About';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfUse from './pages/TermsOfUse';
import ContactSupport from './pages/ContactSupport';
import NotFound from './pages/NotFound';

// Code-split heavy interactive and protected workspace pages
const CreateInvoice = lazy(() => import('./pages/CreateInvoice'));
const Invoices = lazy(() => import('./pages/Invoices'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const BusinessProfile = lazy(() => import('./pages/BusinessProfile'));
const Items = lazy(() => import('./pages/Items'));
const Customers = lazy(() => import('./pages/Customers'));
const Reports = lazy(() => import('./pages/Reports'));
const Subscription = lazy(() => import('./pages/Subscription'));
const Admin = lazy(() => import('./pages/Admin'));
const Signup = lazy(() => import('./pages/Signup'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));

function HomeRoute() {
  const { currentUser, passwordRecoveryMode } = useAuth();
  if (passwordRecoveryMode) {
    return <Navigate to="/reset-password" replace />;
  }
  if (typeof window !== 'undefined' && parseAuthRedirectError(window.location.hash, window.location.search)) {
    return <ResetPassword />;
  }
  return currentUser ? <Dashboard /> : <Landing />;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-[#fafafa] text-slate-900 flex flex-col font-sans pb-16 md:pb-0">
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<div className="min-h-[60vh] bg-[#fafafa] flex items-center justify-center text-slate-400 text-sm">Loading...</div>}>
              <Routes>
                {/* Homepage for logged-out visitors is Landing; for logged-in users is Dashboard */}
                <Route path="/" element={<HomeRoute />} />
                <Route path="/landing" element={<Navigate to="/" replace />} />

                {/* High-Intent Keyword Landing Pages */}
                <Route path="/gst-bill-kaise-banaye" element={<GstBillKaiseBanaye />} />
                <Route path="/vyapar-alternative-free" element={<VyaparAlternativeFree />} />
                <Route path="/gst-invoice-format" element={<GstInvoiceFormat />} />
                <Route path="/invoice-templates" element={<InvoiceTemplates />} />
                <Route path="/handwritten-gst-bill-format" element={<HandwrittenGstBillFormat />} />
                <Route path="/gst-calculator" element={<GstCalculator />} />
                <Route path="/hsn-code-finder" element={<HsnCodeFinder />} />
                <Route path="/sac-code-list" element={<SacCodeListPage />} />
                <Route path="/hsn-code/:chapterSlug" element={<HsnChapterPage />} />
                <Route path="/free-billing-software-for-shop" element={<FreeBillingSoftwareForShop />} />
                <Route path="/about" element={<About />} />

                {/* Instant Guest Billing Routes */}
                <Route path="/invoices/new" element={<CreateInvoice />} />
                <Route path="/invoice-generator" element={<Navigate to="/invoices/new" replace />} />

                {/* Public Policy & Support Pages */}
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms-of-use" element={<TermsOfUse />} />
                <Route path="/contact" element={<ContactSupport canonicalPath="/contact" />} />
                <Route path="/support" element={<ContactSupport canonicalPath="/support" />} />

                {/* Auth Routes */}
                <Route path="/signup" element={<Signup />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Protected Workspace Routes */}
                <Route 
                  path="/profile" 
                  element={
                    <ProtectedRoute>
                      <BusinessProfile />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/invoices" 
                  element={
                    <ProtectedRoute>
                      <Invoices />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/items" 
                  element={
                    <ProtectedRoute>
                      <Items />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/inventory" 
                  element={
                    <ProtectedRoute>
                      <Items />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/customers" 
                  element={
                    <ProtectedRoute>
                      <Customers />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/parties" 
                  element={
                    <ProtectedRoute>
                      <Customers />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/clients" 
                  element={
                    <ProtectedRoute>
                      <Customers />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/reports" 
                  element={
                    <ProtectedRoute>
                      <Reports />
                    </ProtectedRoute>
                  } 
                />
                <Route path="/subscription" element={<Subscription />} />
                <Route 
                  path="/admin" 
                  element={
                    <ProtectedRoute>
                      <Admin />
                    </ProtectedRoute>
                  } 
                />

                {/* Catch-all 404 with noindex to prevent soft-404 indexing */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>
          <WhatsAppSupportWidget />
          <Footer />
        </div>
      </AuthProvider>
    </Router>
  );
}
