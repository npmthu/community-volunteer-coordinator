import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apolloClient } from '../lib/apollo-client';
import { RegisterDocument } from '../generated/graphql';
import logo from '../assets/logo.svg';

type RegisterRole = 'VOLUNTEER' | 'COORDINATOR';

function parseRoleFromQuery(value: string | null): RegisterRole {
  return value?.toUpperCase() === 'COORDINATOR' ? 'COORDINATOR' : 'VOLUNTEER';
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RegisterRole>(() => parseRoleFromQuery(roleParam));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRole(parseRoleFromQuery(roleParam));
  }, [roleParam]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedFullName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    setError('');
    setMessage('');

    if (!normalizedFullName || !normalizedEmail || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await apolloClient.mutate({
        mutation: RegisterDocument,
        variables: {
          fullName: normalizedFullName,
          email: normalizedEmail,
          password,
          role,
        },
      });

      setMessage('Registration successful. Please check your email.');

      window.setTimeout(() => {
        navigate('/login');
      }, 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#E2E8E4] px-5 py-8">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl"
        noValidate
      >
        <img src={logo} alt="CoordiNet" className="mx-auto mb-4 h-20 w-20 object-contain" />

        <h1 className="mb-2 text-center text-3xl font-bold text-[#4F6D3A]">Create account</h1>

        <p className="mb-6 text-center text-sm text-slate-500">Join CoordiNet today</p>

        <input
          required
          disabled={loading}
          autoComplete="name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Full name"
          className="mb-4 h-14 w-full rounded-full border px-5 outline-none focus:border-[#4F6D3A] disabled:opacity-60"
        />

        <input
          required
          disabled={loading}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          className="mb-4 h-14 w-full rounded-full border px-5 outline-none focus:border-[#4F6D3A] disabled:opacity-60"
        />

        <div className="mb-4">
          <label htmlFor="role" className="mb-2 block pl-2 text-sm font-semibold text-slate-700">
            Choose your role
          </label>

          <select
            id="role"
            name="role"
            required
            disabled={loading}
            value={role}
            onChange={(event) => setRole(event.target.value as RegisterRole)}
            className="h-14 w-full rounded-full border bg-white px-5 text-slate-700 outline-none focus:border-[#4F6D3A] disabled:opacity-60"
          >
            <option value="VOLUNTEER">Volunteer</option>
            <option value="COORDINATOR">Coordinator</option>
          </select>
        </div>

        <div className="mb-4 flex h-14 items-center rounded-full border px-5 focus-within:border-[#4F6D3A]">
          <input
            required
            disabled={loading}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className="w-full outline-none disabled:opacity-60"
          />

          <button
            type="button"
            disabled={loading}
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <Eye /> : <EyeOff />}
          </button>
        </div>

        <div className="mb-4 flex h-14 items-center rounded-full border px-5 focus-within:border-[#4F6D3A]">
          <input
            required
            disabled={loading}
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Confirm password"
            className="w-full outline-none disabled:opacity-60"
          />

          <button
            type="button"
            disabled={loading}
            onClick={() => setShowConfirm((value) => !value)}
            aria-label={showConfirm ? 'Hide password' : 'Show password'}
          >
            {showConfirm ? <Eye /> : <EyeOff />}
          </button>
        </div>

        {error && (
          <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
        )}

        {message && (
          <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-14 w-full rounded-full bg-[#4F6D3A] font-semibold text-white transition hover:bg-[#354d2b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Creating account...' : 'Sign up'}
        </button>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#4F6D3A] hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}

export default RegisterPage;
