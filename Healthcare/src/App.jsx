import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import styles from './style';
import { About, Services, CTA, Footer, Navbar, Hero, Chatbot } from "./components";
import {
  CalmRibbon,
  WhyAndPalaceSection,
  SafeAndRadioSection,
  CareAndFaqSection,
} from "./components/LandingSections";
import { Login } from "./components/Auth";
import CheckInForm from "./components/Auth/CheckInForm";
import { Dashboard } from "./components/Dashboard";
import AdminLogin from "./components/Admin/AdminLogin";
import AdminDashboard from "./components/Admin/AdminDashboard";
import ReframeGame from './components/ReframeGame/ReframeGame';
import ReframeWorldTest from './components/ReframeGame/ReframeWorldTest';
import ThoughtBattleGame from './ThoughtBattleGame';
import LifeQuestGame from './components/LifeQuest/LifeQuestGame';
import EmotionQuestGame from './components/EmotionQuest/EmotionQuestGame';
import { authAPI } from './services/api';
import GrowingTreeGame from './components/GrowingTree/GrowingTreeGame';

// ProtectedRoute: redirects to /login if not authenticated
const ProtectedRoute = ({ children }) => {
  const isAuth = authAPI.isAuthenticated();
  return isAuth ? children : <Navigate to="/login" replace />;
};

const App = () => {
  useEffect(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('dark');
    try {
      localStorage.removeItem('vitalease_theme');
    } catch {}
  }, []);

  return (
    <Router>
      <Routes>
        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/check-in"
          element={
            <ProtectedRoute>
              <CheckInPage />
            </ProtectedRoute>
          }
        />

        {/* Protected Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Game Routes — all survive page reload */}
        <Route path="/games/thought-battle" element={<ProtectedRoute><GameShell><ThoughtBattleGamePage /></GameShell></ProtectedRoute>} />
        <Route path="/games/life-quest" element={<ProtectedRoute><GameShell><LifeQuestGamePage /></GameShell></ProtectedRoute>} />
        <Route path="/games/emotion-quest" element={<ProtectedRoute><GameShell><EmotionQuestGamePage /></GameShell></ProtectedRoute>} />
        <Route path="/games/reframe" element={<ProtectedRoute><GameShell><ReframeGamePage /></GameShell></ProtectedRoute>} />

        <Route path="/games/growing-tree" element={<ProtectedRoute><GameShell><GrowingTreeGamePage /></GameShell></ProtectedRoute>} />

        {/* Legacy reframe-game routes (kept for backwards compat) */}
        <Route path="/reframe-game" element={<ProtectedRoute><GameShell><ReframeGamePage /></GameShell></ProtectedRoute>} />
        <Route path="/reframe-game/world-test" element={<GameShell><ReframeWorldTest /></GameShell>} />

        {/* Home / Landing */}
        <Route path="/" element={<MainLandingPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

// ── Game Shell (allows Inspect on right-click while preventing image/canvas copy & save) ──
const GameShell = ({ children }) => {
  useEffect(() => {
    const blockDrag = (e) => {
      if (e.target?.tagName === 'IMG' || e.target?.tagName === 'CANVAS') {
        e.preventDefault();
      }
    };
    window.addEventListener('dragstart', blockDrag, true);
    return () => {
      window.removeEventListener('dragstart', blockDrag, true);
    };
  }, []);

  return (
    <div className="game-shell">
      {children}
    </div>
  );
};

// ── Game Page Wrappers ────────────────────────────────────────────────────────
const ThoughtBattleGamePage = () => {
  const navigate = useNavigate();
  return <ThoughtBattleGame onExit={() => navigate('/dashboard')} />;
};

const LifeQuestGamePage = () => {
  const navigate = useNavigate();
  return <LifeQuestGame onExit={() => navigate('/dashboard')} />;
};

const EmotionQuestGamePage = () => {
  const navigate = useNavigate();
  return <EmotionQuestGame onExit={() => navigate('/dashboard')} />;
};

const ReframeGamePage = () => {
  const navigate = useNavigate();
  return <ReframeGame onExit={() => navigate('/dashboard')} />;
};

const GrowingTreeGamePage = () => {
  const navigate = useNavigate();
  return <GrowingTreeGame onExit={() => navigate('/dashboard')} />;
};

// ── Auth Page Wrappers ────────────────────────────────────────────────────────
// Login Page wrapper (redirects to /dashboard if already logged in)
const LoginPage = () => {
  const navigate = useNavigate();
  const isAuth = authAPI.isAuthenticated();

  if (isAuth) return <Navigate to="/dashboard" replace />;

  const handleLogin = () => {
    navigate('/check-in', { replace: true });
  };

  return <Login onLogin={handleLogin} />;
};

// Post-login Check-In Page wrapper
const CheckInPage = () => {
  const navigate = useNavigate();
  const currentUser = authAPI.getCurrentUser();

  return (
    <CheckInForm
      user={currentUser}
      onComplete={() => navigate('/dashboard#mental-health', { replace: true })}
      onSkip={() => navigate('/dashboard', { replace: true })}
    />
  );
};

// Dashboard Page wrapper
const DashboardPage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = authAPI.getCurrentUser();
    if (savedUser) setUser(savedUser);
  }, []);

  const handleLogout = () => {
    authAPI.logout();
    navigate('/', { replace: true });
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  const handleUserUpdate = (updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
    try {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <Dashboard
      user={user}
      onLogout={handleLogout}
      onBackToHome={handleBackToHome}
      onUserUpdate={handleUserUpdate}
    />
  );
};

// Main Landing Page Component
const MainLandingPage = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    setIsAuthenticated(authAPI.isAuthenticated());
  }, []);

  const handleGoToDashboard = () => {
    if (authAPI.isAuthenticated()) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="bg-[#E2F4EC] w-full overflow-hidden">
      <div className="bg-[#E2F4EC] border-b-[3px] border-[#131126] w-full min-h-[92vh] flex flex-col">
        <div className={`${styles.paddingX} ${styles.flexCenter} flex-1 w-full`}>
          <div className={`${styles.boxWidth} flex flex-col min-h-[92vh]`}>
            <nav className="w-full">
              <Navbar
                isAuthenticated={isAuthenticated}
                onGetStarted={handleGoToDashboard}
              />
            </nav>
            <div className="flex-1 flex items-center">
              <Hero onGetStarted={handleGoToDashboard} />
            </div>
          </div>
        </div>
      </div>

      {/* Calm Ribbon */}
      <CalmRibbon />

      {/* Find your calm */}
      <div className={`bg-white border-b-[3px] border-[#131126] ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth}`}>
          <About onSelectRoom={handleGoToDashboard} />
        </div>
      </div>

      {/* Why games help & A peek inside the palace */}
      <WhyAndPalaceSection />

      {/* Built to feel safe & Magical Radio preview */}
      <SafeAndRadioSection />

      {/* Meet your guides */}
      <div className={`bg-white ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth}`}>
          <Services />
        </div>
      </div>

      {/* Care limits, Design principles & FAQ */}
      <CareAndFaqSection />

      <CTA onGetStarted={handleGoToDashboard} />
      <Footer
        onGetStarted={handleGoToDashboard}
        isAuthenticated={isAuthenticated}
      />

      {/* floating Chatbot */}
      <Chatbot />
    </div>
  );
};

export default App;