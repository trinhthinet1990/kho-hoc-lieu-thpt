import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { PendingBanner } from './components/layout/PendingBanner';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';
import { LoginPage } from './pages/LoginPage';
import { MyLearningPage } from './pages/MyLearningPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ResourcePage } from './pages/ResourcePage';
import { SubjectPage } from './pages/SubjectPage';

function OnboardingRedirectGate() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (
    !loading &&
    user &&
    profile &&
    !profile.profile_completed &&
    location.pathname !== '/ho-so-khoi-tao'
  ) {
    return <Navigate to="/ho-so-khoi-tao" replace />;
  }

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
          <Header />
          <PendingBanner />
          <OnboardingRedirectGate />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Routes>
              {/* Khu vực công khai */}
              <Route path="/" element={<HomePage />} />
              <Route path="/mon/:subjectSlug" element={<SubjectPage />} />
              <Route path="/bai-hoc/:lessonSlug" element={<LessonPage />} />
              <Route path="/hoc-lieu/:resourceId" element={<ResourcePage />} />

              {/* Khu vực xác thực & học tập cá nhân */}
              <Route path="/dang-nhap" element={<LoginPage />} />
              <Route
                path="/ho-so-khoi-tao"
                element={
                  <ProtectedRoute requireCompletedProfile={false}>
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hoc-tap-cua-toi"
                element={
                  <ProtectedRoute requireActive>
                    <MyLearningPage />
                  </ProtectedRoute>
                }
              />

              {/* Khu vực Quản trị Admin */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireActive requireAdmin>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
