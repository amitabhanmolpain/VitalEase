import { useState, useEffect } from "react";
import { Toaster } from 'react-hot-toast';
import socketService from '../../services/socket';
import styles from "../../style";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHome from "./DashboardHome";
import MentalHealthSection from "./MentalHealthSection";
import ProfileSection from "./ProfileSection";

// Sections that are valid hash targets (must match sidebar item ids)
const VALID_SECTIONS = [
  "home", "mental-health", "games", "leaderboard", "profile"
];

// Read section from URL hash
const getSectionFromHash = () => {
  const hash = window.location.hash.replace("#", "");
  return VALID_SECTIONS.includes(hash) ? hash : "home";
};

const Dashboard = ({ user, onLogout, onBackToHome, onUserUpdate }) => {
  // Initialise from URL hash so reload restores the same section
  const [activeSection, setActiveSectionState] = useState(getSectionFromHash);
  const [showGame, setShowGame] = useState(false);

  // Keep URL hash in sync whenever section changes
  const setActiveSection = (section) => {
    setActiveSectionState(section);
    window.location.hash = section;
  };

  // Also listen for browser back/forward hash changes
  useEffect(() => {
    const onHashChange = () => {
      const section = getSectionFromHash();
      setActiveSectionState(section);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Connect to WebSocket for real-time updates
  useEffect(() => {
    socketService.connect();
    console.log('User Dashboard connected to WebSocket');
  }, []);

  const renderSection = () => {
    switch (activeSection) {
      case "home":
        return <DashboardHome user={user} setActiveSection={setActiveSection} />;
      case "mental-health":
        return <MentalHealthSection key="mental-health" showGame={showGame} setShowGame={setShowGame} />;
      case "games":
        return <MentalHealthSection key="games" showGame={showGame} setShowGame={setShowGame} defaultTab="games" />;
      case "leaderboard":
        return <MentalHealthSection key="leaderboard" showGame={showGame} setShowGame={setShowGame} defaultTab="leaderboard" />;
      case "profile":
        return <ProfileSection user={user} onUserUpdate={onUserUpdate} />;
      default:
        return <DashboardHome user={user} setActiveSection={setActiveSection} />;
    }
  };

  return (
    <div className={`min-h-screen ${showGame ? 'bg-[#14120F]' : 'bg-[#FBF0D1]'}`}>
      <Toaster position="top-right" toastOptions={{
        style: {
          background: '#FDF6DE',
          color: '#14120F',
          border: '2px solid #14120F',
          boxShadow: '3px 3px 0 #14120F',
          fontFamily: "'Space Mono', monospace",
          fontSize: '12px',
          fontWeight: 'bold',
        },
      }} />
      <div className="flex">
        {/* Sidebar - Hide when game is active */}
        {!showGame && (
          <DashboardSidebar
            activeSection={activeSection}
            setActiveSection={setActiveSection}
            onLogout={onLogout}
            onBackToHome={onBackToHome}
            user={user}
          />
        )}

        {/* Main Content */}
        <div className={`flex-1 ${showGame ? '' : 'ml-0 md:ml-64'} min-h-screen`}>
          <div className={showGame ? '' : `${styles.paddingX} py-8 md:py-10`}>
            {renderSection()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
