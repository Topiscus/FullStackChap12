import { Link } from 'react-router';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { logout } from '../features/auth/authSlice';

export function Navigation() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();

  return (
    <header className="site-header">
      <Link className="site-brand" to="/">
        <span className="site-brand-mark" aria-label="Home">✳</span>
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        <Link className="site-nav-active" to="/">Explore</Link>
        {isAuthenticated && <Link to="/posts/new">Write</Link>}
      </nav>
      <div className="site-actions">
        {isAuthenticated ? (
          <>
            <Link className="site-profile" to="/profile">
              {user?.username}
            </Link>
            {user?.role === 'ADMIN' && <Link className="site-profile" to="/admin">Admin</Link>}
            <button
              className="site-signin"
              type="button"
              onClick={() => dispatch(logout())}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link className="site-signin" to="/login">Sign in</Link>
            <Link className="site-join" to="/register">Get started</Link>
          </>
        )}
      </div>
    </header>
  );
}
