import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { apolloClient } from '../../lib/apollo-client';
import { ResetPasswordDocument } from '../../generated/graphql';
import { ActionButton } from '@/shared/components/button';
import { LinkButton } from '@/shared/components/button/LinkButton';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Reset token is missing.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await apolloClient.mutate({
        mutation: ResetPasswordDocument,
        variables: {
          token,
          newPassword,
        },
      });

      setMessage('Password reset successfully. You can now sign in.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This reset link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-5 py-8">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl"
      >
        <h1 className="mb-2 text-center text-3xl font-bold text-[#4F6D3A]">Reset password</h1>

        <p className="mb-6 text-center text-sm text-slate-500">Enter your new password below.</p>

        <div className="mb-4 flex h-14 items-center rounded-full border px-5">
          <input
            required
            disabled={loading}
            type={showPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="New password"
            className="w-full outline-none"
          />

          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            disabled={loading}
          >
            {showPassword ? <Eye /> : <EyeOff />}
          </button>
        </div>

        <div className="mb-4 flex h-14 items-center rounded-full border px-5">
          <input
            required
            disabled={loading}
            type={showConfirm ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Confirm new password"
            className="w-full outline-none"
          />

          <button
            type="button"
            onClick={() => setShowConfirm((value) => !value)}
            disabled={loading}
          >
            {showConfirm ? <Eye /> : <EyeOff />}
          </button>
        </div>

        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        {message && <p className="mb-4 text-sm text-green-700">{message}</p>}

        <ActionButton
          size="lg"
          type="submit"
          disabled={loading}
          variant="default"
          className="h-14 w-full"
        >
          {loading ? 'Resetting...' : 'Reset password'}
        </ActionButton>

        <div className="mt-5 flex justify-center">
          <LinkButton asChild variant="link" className="px-0 text-sm font-semibold text-[#4F6D3A]">
            <Link to="/login">Back to login</Link>
          </LinkButton>
        </div>
      </form>
    </main>
  );
}

export default ResetPasswordPage;
