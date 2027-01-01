import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apolloClient } from '../../lib/apollo-client';
import { VerifyEmailDocument } from '../../generated/graphql';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [message, setMessage] = useState('Verifying your email...');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setMessage('Verification token is missing.');
      return;
    }

    async function verifyEmail() {
      try {
        await apolloClient.mutate({
          mutation: VerifyEmailDocument,
          variables: { token },
        });

        setSuccess(true);
        setMessage('Your email has been verified successfully.');
      } catch {
        setMessage('This verification link is invalid or has expired.');
      }
    }

    void verifyEmail();
  }, [searchParams]);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-5">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
        <h1 className={`mb-4 text-2xl font-bold ${success ? 'text-green-700' : 'text-red-600'}`}>
          {success ? 'Email verified' : 'Email verification'}
        </h1>

        <p className="mb-6 text-slate-600">{message}</p>

        <Link
          to="/login"
          className="inline-flex rounded-full bg-[#4F6D3A] px-6 py-3 font-semibold text-white"
        >
          Go to login
        </Link>
      </section>
    </main>
  );
}
