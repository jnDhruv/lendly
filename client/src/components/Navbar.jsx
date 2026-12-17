import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-700">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white text-sm">L</span>
          <span>Lendly</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <Link to="/" className="min-h-[44px] inline-flex items-center rounded-lg px-3 text-slate-700 hover:bg-slate-100">
            Browse
          </Link>
          {user ? (
            <>
              <Link to="/items/new" className="min-h-[44px] inline-flex items-center rounded-lg px-3 text-slate-700 hover:bg-slate-100">
                + Lend Item
              </Link>
              <Link to="/dashboard" className="min-h-[44px] inline-flex items-center rounded-lg px-3 text-slate-700 hover:bg-slate-100">
                Dashboard
              </Link>
              <Link to={`/users/${user.id}`} className="min-h-[44px] inline-flex items-center rounded-lg px-3 text-slate-700 hover:bg-slate-100">
                Profile
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] inline-flex items-center rounded-lg px-3 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="min-h-[44px] inline-flex items-center rounded-lg px-3 text-slate-700 hover:bg-slate-100">
                Log in
              </Link>
              <Link
                to="/signup"
                className="min-h-[44px] inline-flex items-center rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
