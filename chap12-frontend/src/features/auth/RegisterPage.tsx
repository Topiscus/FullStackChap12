import { useActionState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { register } from './authSlice';
import { useNavigate, Link } from 'react-router';
import './auth.css';

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { error } = useAppSelector((state) => state.auth);

  const [, submitAction, isPending] = useActionState(
    async (_prev: null, formData: FormData) => {
      const email = formData.get('email') as string;
      const password = formData.get('password') as string;
      const username = formData.get('username') as string;

      const result = await dispatch(register({ email, password, username }));

      if (register.fulfilled.match(result)) {
        navigate('/', { replace: true });
      }

      return null;
    },
    null
  );

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="auth-eyebrow">MAKE YOURSELF AT HOME</p>
        <h1>Join the conversation.</h1>
        <p className="auth-description">Create an account and find your next good read.</p>
        <form action={submitAction}>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <label className="auth-field">
            Username
            <input
              name="username"
              type="text"
              placeholder="How should we call you?"
              autoComplete="username"
              required
            />
          </label>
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
              placeholder="Create a password"
              autoComplete="new-password"
              required
            />
          </label>
          <button className="auth-submit" type="submit" disabled={isPending}>
            {isPending ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
