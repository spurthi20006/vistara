import { useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ToastProvider } from './context/ToastContext';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { Layout } from './components/Layout';
import { captureUtmParams } from './utils/utm';
import { HomePage } from './pages/HomePage';
import { AlumniPage } from './pages/AlumniPage';
import { StudentsPage } from './pages/StudentsPage';
import { ProfileDetailPage } from './pages/ProfileDetailPage';
import { CommunitiesPage } from './pages/CommunitiesPage';
import { CommunityDetailPage } from './pages/CommunityDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { HackathonsPage } from './pages/HackathonsPage';
import { HackathonDetailPage } from './pages/HackathonDetailPage';
import { MyProfilePage } from './pages/MyProfilePage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { NotFoundPage } from './pages/NotFoundPage';

const scrollPositionsByKey = new Map();

function RouteEffects() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const activeKeyRef = useRef(location.key);
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    captureUtmParams(location.search);
  }, [location.search]);

  useEffect(() => {
    const handleScroll = () => {
      scrollPositionsByKey.set(activeKeyRef.current, window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const prevKey = activeKeyRef.current;
    const prevPathname = prevPathnameRef.current;
    activeKeyRef.current = location.key;
    prevPathnameRef.current = location.pathname;

    if (location.pathname === prevPathname) {
      if (!scrollPositionsByKey.has(location.key)) {
        scrollPositionsByKey.set(
          location.key,
          scrollPositionsByKey.get(prevKey) ?? window.scrollY
        );
      }
      return;
    }

    if (navigationType === 'POP') {
      const savedY = scrollPositionsByKey.get(location.key) ?? 0;
      const frame = window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'instant' });
      });
      return () => window.cancelAnimationFrame(frame);
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
    return undefined;
  }, [location.key, location.pathname, navigationType]);

  return null;
}

function ProtectedRoute({ children, disallowedRoles = [], allowCommunity = false }) {
  const { currentUser } = useAppData();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role === 'community' && !allowCommunity) {
    return <Navigate to="/profile" replace />;
  }
  if (disallowedRoles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export function App() {
  return (
    <HelmetProvider>
      <ToastProvider>
        <AppDataProvider>
          <BrowserRouter>
            <RouteEffects />
            <Layout>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
                <Route path="/alumni" element={<ProtectedRoute><AlumniPage /></ProtectedRoute>} />
                <Route path="/alumni/:id" element={<ProtectedRoute allowCommunity><ProfileDetailPage kind="alumni" /></ProtectedRoute>} />
                <Route path="/students" element={<ProtectedRoute><StudentsPage /></ProtectedRoute>} />
                <Route path="/students/:id" element={<ProtectedRoute allowCommunity><ProfileDetailPage kind="student" /></ProtectedRoute>} />
                <Route path="/communities" element={<ProtectedRoute disallowedRoles={['alumni']}><CommunitiesPage /></ProtectedRoute>} />
                <Route path="/communities/:id" element={<ProtectedRoute disallowedRoles={['alumni']}><CommunityDetailPage /></ProtectedRoute>} />
                <Route path="/projects" element={<ProtectedRoute><ProjectsPage /></ProtectedRoute>} />
                <Route path="/projects/:id" element={<ProtectedRoute><ProjectDetailPage /></ProtectedRoute>} />
                <Route path="/questions" element={<ProtectedRoute><QuestionsPage /></ProtectedRoute>} />
                <Route path="/hackathons" element={<ProtectedRoute disallowedRoles={['alumni']}><HackathonsPage /></ProtectedRoute>} />
                <Route path="/hackathons/:id" element={<ProtectedRoute disallowedRoles={['alumni']}><HackathonDetailPage /></ProtectedRoute>} />
                <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute allowCommunity><NotificationsPage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute allowCommunity><MyProfilePage /></ProtectedRoute>} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </AppDataProvider>
      </ToastProvider>
    </HelmetProvider>
  );
}

export default App;
