import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { ResetPassword } from './pages/ResetPassword';
import { Dashboard } from './pages/Dashboard';
import { Books } from './pages/Books';
import { BookDetail } from './pages/BookDetail';
import { UploadBook } from './pages/UploadBook';
import { ReadingGoals } from './pages/ReadingGoals';
import { ReadingGroups } from './pages/ReadingGroups';
import { GroupDetail } from './pages/GroupDetail';
import { Reader } from './pages/Reader';
import { GroupReader } from './pages/GroupReader';
import { AIChat } from './pages/AIChat';
import { Profile } from './pages/Profile';
import { Reports } from './pages/Reports';
import type { UserProfile } from './types';
import { apiService } from './lib/supabase';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Detect if user opened a password reset recovery link
  const isRecoveryMode =
    window.location.hash.includes('type=recovery') ||
    window.location.search.includes('type=recovery') ||
    window.location.href.includes('type=recovery') ||
    sessionStorage.getItem('dibook_recovery_mode') === 'true';

  useEffect(() => {
    async function checkAuth() {
      try {
        const currentUser = await apiService.getCurrentUser();
        setUser(currentUser);
      } catch (err) {
        console.error('Error fetching auth user:', err);
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, []);

  const handleLogout = async () => {
    await apiService.logout();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0d12] flex items-center justify-center text-gray-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-serif-title text-white font-bold">DiBook Plataforma</span>
        </div>
      </div>
    );
  }

  // If recovery token arrives at root / or any route other than /reset-password, auto-redirect natively to /reset-password
  if (isRecoveryMode && !window.location.pathname.startsWith('/reset-password')) {
    sessionStorage.setItem('dibook_recovery_mode', 'true');
    window.location.replace('/reset-password' + window.location.search + window.location.hash);
    return null;
  }

  return (
    <BrowserRouter>
      <Routes>
        
        {/* LANDING PAGE (ROOT ROUTE FOR UNAUTHENTICATED VISITORS) */}
        <Route
          path="/"
          element={
            user && !isRecoveryMode ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LandingPage />
            )
          }
        />

        {/* PUBLIC AUTH ROUTES */}
        <Route
          path="/login"
          element={
            user && !isRecoveryMode ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLoginSuccess={(u) => setUser(u)} />
            )
          }
        />
        <Route
          path="/reset-password"
          element={<ResetPassword onLoginSuccess={(u) => setUser(u)} />}
        />

        {/* STANDARD FULLSCREEN READER ROUTE */}
        <Route
          path="/read/:id"
          element={
            user && !isRecoveryMode ? (
              <Reader user={user} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* EXCLUSIVE GROUP CO-READING ROOM ROUTE */}
        <Route
          path="/groups/:groupId/read/:bookId"
          element={
            user && !isRecoveryMode ? (
              <GroupReader user={user} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* PROTECTED APP LAYOUT WITH FULL TOP HEADER & FIXED SIDEBAR */}
        <Route
          path="*"
          element={
            user && !isRecoveryMode ? (
              <div className="min-h-screen bg-[#0b0d12] flex flex-col pb-16 md:pb-0 relative">
                <Navbar user={user} onLogout={handleLogout} />
                
                <div className="flex-1 flex w-full px-3 sm:px-6 py-4 sm:py-6">
                  {/* Fixed Sidebar on Desktop */}
                  <Sidebar />

                  {/* Main Page Content with Margin Offset for Fixed Sidebar */}
                  <main className="flex-1 md:ml-64 px-1 sm:px-4 md:px-6 py-1 sm:py-2 overflow-x-hidden w-full">
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard user={user} />} />
                      <Route path="/books" element={<Books user={user} />} />
                      <Route path="/books/:id" element={<BookDetail user={user} />} />
                      <Route path="/groups" element={<ReadingGroups user={user} />} />
                      <Route path="/groups/:id" element={<GroupDetail user={user} />} />
                      <Route path="/upload" element={<UploadBook user={user} />} />
                      <Route path="/goals" element={<ReadingGoals user={user} />} />
                      <Route path="/reports" element={<Reports user={user} />} />
                      <Route path="/chat" element={<AIChat user={user} />} />
                      <Route
                        path="/profile"
                        element={
                          <Profile
                            user={user}
                            onUpdateUser={(u) => setUser(u)}
                            onLogout={handleLogout}
                          />
                        }
                      />
                      <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                  </main>
                </div>

                {/* Mobile Bottom Bar Nav */}
                <MobileNav />
              </div>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

      </Routes>
    </BrowserRouter>
  );
}
