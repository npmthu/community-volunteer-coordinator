import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apolloClient } from '../../lib/apollo-client';
import { ForgotPasswordDocument } from '../../generated/graphql';
import { ActionButton } from '@/shared/components/button';
import { LinkButton } from '@/shared/components/button/LinkButton';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      await apolloClient.mutate({
        mutation: ForgotPasswordDocument,
        variables: { email: email.trim().toLowerCase() },
      });

      setMessage('If this email exists, a password reset link has been sent.');
    } catch {
      setMessage('Unable to send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-5">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <h1 className="mb-2 text-3xl font-bold text-[#4F6D3A]">Forgot Password</h1>

        <p className="mb-6 text-sm text-slate-500">
          Enter your email and we will send you a password reset link.
        </p>

        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          className="mb-4 h-14 w-full rounded-full border px-5 outline-none focus:border-[#4F6D3A]"
        />

        <ActionButton
          size="lg"
          type="submit"
          disabled={loading}
          variant="default"
          className="h-14 w-full"
        >
          {loading ? 'Sending...' : 'Send reset link'}
        </ActionButton>

        {message && <p className="mt-4 text-sm text-[#4F6D3A]">{message}</p>}

        <div className="mt-5 flex justify-center">
          <LinkButton asChild variant="link" className="px-0 text-sm font-semibold text-[#4F6D3A]">
            <Link to="/login">Back to login</Link>
          </LinkButton>
        </div>
      </form>
    </main>
  );
}
