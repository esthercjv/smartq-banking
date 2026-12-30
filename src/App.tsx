import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Landmark, Lock } from 'lucide-react';
import { supabase } from './supabaseClient';
import { logoutAndRedirect } from './logout';

// Common screens
import LandingPage from "./components/LandingPage";
import LoginScreen from './components/LoginScreen';
import StaffLoginScreen from './components/StaffLoginScreen';
import RegisterScreen from './components/RegisterScreen';
import ForgotPasswordScreen from './components/ForgotPasswordScreen';
import ResetPasswordScreen from './components/ResetPasswordScreen';

// Core Role-Protected Dashboards & Shared UI
import CustomerDashboard from './components/CustomerDashboard';
import QueueRegistration from './components/QueueRegistration';
import StatusMonitoring from './components/StatusMonitoring';
import QueueControlCenter from './components/QueueControlCenter';
import AdminDashboard from './components/AdminDashboard';
import MyProfile from './components/MyProfile';

// Secondary admin/manager sub-pages
import {
  AnalyticsScreen,
  ReportsScreen,
  CounterManagementScreen,
  ServiceManagementScreen,
  UserManagementScreen,
  WaitTimePredictionScreen
} from './components/AdminSubPages';

// ─── Protected Route ────────────────────────────────────────────────────────
interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

const IDLE_MINUTES = 30;

function useIdleLogout(enabled: boolean, minutes: number) {
  const navigate = useNavigate();
  useEffect(() => {
    if (!enabled) return;
    let timeout: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timeout);
      timeout = setTimeout(async () => {
        await logoutAndRedirect(navigate, '/staff-login');
      }, minutes * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    events.forEach(e => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timeout);
      events.forEach(e => window.removeEventListener(e, reset));
    };
  }, [enabled, minutes, navigate]);
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session;
      if (!session) {
        setAllowed(false);
        setChecking(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      const userRole = profile?.role as string | undefined;
      setRole(userRole ?? null);

      if (!allowedRoles || (userRole && allowedRoles.includes(userRole))) {
        setAllowed(true);
      } else {
        setAllowed(false);
      }

      setChecking(false);
    });
  }, []);

  useIdleLogout(role === 'staff' || role === 'manager' || role === 'admin', IDLE_MINUTES);

  if (checking) {
    return (
      <div className="min-h-dvh bg-[#0A1F44] flex items-center justify-center">
        <div className="text-white/50 text-sm font-medium animate-pulse">Verifying session...</div>
      </div>
    );
  }

  if (!allowed) {
    if (!role) {
      return allowedRoles && allowedRoles.includes('customer') ? <Navigate to="/login" replace /> : <Navigate to="/staff-login" replace />;
    }
    if (role === 'customer') return <Navigate to="/customer-dashboard" replace />;
    if (role === 'staff') return <Navigate to="/queue-control-center" replace />;
    if (role === 'manager' || role === 'admin') return <Navigate to="/admin-dashboard" replace />;
    return allowedRoles && allowedRoles.includes('customer') ? <Navigate to="/login" replace /> : <Navigate to="/staff-login" replace />;
  }

  return <>{children}</>;
}
// ─── Auth Layout ─────────────────────────────────────────────────────────────
interface AuthLayoutProps {
  children: React.ReactNode;
  isStaff?: boolean;
}

function AuthLayout({ children, isStaff }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh w-full bg-[#0A1F44] flex relative overflow-hidden font-sans">
      {/* Subtle Geometric Overlay */}
      <div className="absolute inset-0 geometric-overlay pointer-events-none" />

      {/* Left Branding Section */}
      <div className="hidden md:flex md:w-[400px] bg-[#0C2755] flex-col justify-between p-12 shrink-0 border-r border-white/5 relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-secondary-container rounded-xl flex items-center justify-center shadow-lg">
              <Landmark className="w-6 h-6 text-[#0A1F44]" />
            </div>
            <span className="text-2xl font-black text-white tracking-tight">
              Smart<span className="text-secondary-container">Q</span>
            </span>
          </div>

          {isStaff ? (
            <>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl font-serif font-semibold text-white leading-tight">
                  Staff Portal
                </h1>
                <div className="w-10 h-10 bg-secondary-container rounded-xl flex items-center justify-center shadow-lg shrink-0">
                  <Lock className="w-5 h-5 text-[#0A1F44]" />
                </div>
              </div>
              <span className="text-[#fed977] text-xs font-bold uppercase tracking-wider block mb-5">
                Authorized Personnel Only
              </span>
            </>
          ) : (
            <>
              <h1 className="text-4xl font-serif font-semibold text-white leading-tight mb-5">
                Bank <br />
                <span className="text-secondary-container">Queue Management</span>
              </h1>
              <p className="text-blue-100/60 font-light text-sm leading-relaxed">
                Improve daily operations and customer satisfaction with our real-time queue management system.
              </p>
            </>
          )}
        </div>

      </div>

      {/* Right Form Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 relative z-10 self-center min-h-dvh min-w-0 w-full">
        <div className="absolute top-[-10%] right-[-10%] w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
        {children}
      </div>
    </div>
  );
}

// ─── App Routes ───────────────────────────────────────────────────────────────
function AppRoutes() {
  const navigate = useNavigate();
  return (
    <Routes>
      {/* Entrance paths */}
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/login"
        element={
          <AuthLayout>
            <LoginScreen />
          </AuthLayout>
        }
      />

      <Route
        path="/staff-login"
        element={
          <AuthLayout isStaff={true}>
            <StaffLoginScreen />
          </AuthLayout>
        }
      />

      <Route
        path="/register"
        element={
          <AuthLayout>
            <RegisterScreen onNavigate={(p) => navigate(p)} />
          </AuthLayout>
        }
      />

      <Route
        path="/forgot-password"
        element={
          <AuthLayout>
            <ForgotPasswordScreen onNavigate={(p) => navigate(p)} />
          </AuthLayout>
        }
      />

      <Route path="/reset-password" element={<ResetPasswordScreen />} />

      {/* Customer-only routes */}
      <Route path="/customer-dashboard" element={
        <ProtectedRoute allowedRoles={['customer']}>
          <CustomerDashboard />
        </ProtectedRoute>
      } />
      <Route path="/queue-registration" element={
        <ProtectedRoute allowedRoles={['customer']}>
          <QueueRegistration />
        </ProtectedRoute>
      } />
      <Route path="/status-monitoring" element={
        <ProtectedRoute allowedRoles={['customer', 'staff', 'manager']}>
          <StatusMonitoring />
        </ProtectedRoute>
      } />

      {/* Staff-only routes */}
      <Route path="/queue-control-center" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <QueueControlCenter />
        </ProtectedRoute>
      } />

      {/* Manager + Admin routes */}
      <Route path="/admin-dashboard" element={
        <ProtectedRoute allowedRoles={['manager', 'admin']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/analytics" element={
        <ProtectedRoute allowedRoles={['staff', 'manager']}>
          <AnalyticsScreen />
        </ProtectedRoute>
      } />
      <Route path="/reports" element={
        <ProtectedRoute allowedRoles={['manager']}>
          <ReportsScreen />
        </ProtectedRoute>
      } />
      <Route path="/counter-management" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <CounterManagementScreen />
        </ProtectedRoute>
      } />
      <Route path="/service-management" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ServiceManagementScreen />
        </ProtectedRoute>
      } />
      <Route path="/user-management" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <UserManagementScreen />
        </ProtectedRoute>
      } />
      <Route path="/wait-time-prediction" element={
        <ProtectedRoute allowedRoles={['customer']}>
          <WaitTimePredictionScreen />
        </ProtectedRoute>
      } />

      {/* Customer-only route */}
      <Route path="/my-profile" element={
        <ProtectedRoute allowedRoles={['customer']}>
          <MyProfile />
        </ProtectedRoute>
      } />

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  // On phones/tablets, nudge the focused field into view after the on-screen
  // keyboard starts resizing the viewport so it is not hidden behind it.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;
      if (tag === 'INPUT') {
        const type = (target as HTMLInputElement).type;
        if (type === 'checkbox' || type === 'radio' || type === 'button' || type === 'submit') return;
      }
      const smallScreen = window.matchMedia('(max-width: 1023px)').matches;
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      if (!smallScreen && !coarse) return;
      if (target.offsetParent === null) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
      }, 250);
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}