import { useActionState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { login } from './authSlice';
import { useNavigate, useLocation, Link } from 'react-router';
import './auth.css';

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { error } = useAppSelector((state) => state.auth);

  const from =
    (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/';

  const [, submitAction, isPending] = useActionState(
    async (_prev: null, formData: FormData) => {
      const email = formData.get('email') as string;
      const password = formData.get('password') as string;

      const result = await dispatch(login({ email, password }));

      if (login.fulfilled.match(result)) {
        navigate(from, { replace: true });
      }

      return null;
    },
    null
  );

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="auth-eyebrow">WELCOME BACK</p>
        <h1>Good to see you again.</h1>
        <p className="auth-description">Sign in to pick up where you left off.</p>
        <form action={submitAction}>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <label className="auth-field">
            Email address
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label className="auth-field">
            Password
            <input
              name="password"
              type="password"
              placeholder="Your password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="auth-submit" type="submit" disabled={isPending}>
            {isPending ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
