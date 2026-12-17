import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Navbar } from './components/Navbar.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { BrowsePage } from './pages/BrowsePage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ItemDetailPage } from './pages/ItemDetailPage.jsx';
import { ItemFormPage } from './pages/ItemFormPage.jsx';
import { LoanDetailPage } from './pages/LoanDetailPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-32 animate-pulse rounded-xl bg-slate-200" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
            <Routes>
              <Route path="/" element={<BrowsePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/items/new" element={<Protected><ItemFormPage /></Protected>} />
              <Route path="/items/:id" element={<ItemDetailPage />} />
              <Route path="/items/:id/edit" element={<Protected><ItemFormPage /></Protected>} />
              <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
              <Route path="/loans/:id" element={<Protected><LoanDetailPage /></Protected>} />
              <Route path="/users/:id" element={<ProfilePage />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
