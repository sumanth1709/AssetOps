import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Field } from '../../components/common/UI';

export default function AuthPage({ mode }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const registerMode = mode === 'register';

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (
      registerMode &&
      (form.password.length < 8 ||
        !/[A-Za-z]/.test(form.password) ||
        !/\d/.test(form.password))
    )
      return setError(
        'Password must be at least 8 characters including a letter and digit',
      );
    setBusy(true);
    try {
      if (registerMode) await register(form);
      else await login(form);
      toast.success(registerMode ? 'Account created' : 'Welcome back');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to authenticate');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand auth-brand">
          <span>AO</span>
          <strong>AssetOps</strong>
        </div>
        <h1>
          {registerMode ? 'Create employee account' : 'Sign in to AssetOps'}
        </h1>
        <p>
          {registerMode
            ? 'Register to manage your assigned assets and incidents.'
            : 'Enter your credentials to continue.'}
        </p>
        {error && (
          <div className="error-state" role="alert">
            {error}
          </div>
        )}
        {registerMode && (
          <Field label="Full name">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
        )}
        <Field label="Email address">
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Password">
          <input
            required
            type={showPassword ? 'text' : 'password'}
            autoComplete={registerMode ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <label>
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />{' '}
          Show password
        </label>
        {registerMode && (
          <Field label="Department">
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </Field>
        )}
        <button className="button primary" disabled={busy}>
          {busy
            ? 'Please wait...'
            : registerMode
              ? 'Create account'
              : 'Sign in'}
        </button>
        <div className="auth-switch">
          {registerMode ? 'Already registered?' : 'New employee?'}{' '}
          <Link to={registerMode ? '/login' : '/register'}>
            {registerMode ? 'Sign in' : 'Create account'}
          </Link>
        </div>
      </form>
    </div>
  );
}
