import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { apolloClient } from '../lib/apollo-client';
import {
  LoginDocument,
  AuthMeDocument,
  type LoginMutation,
  type LoginMutationVariables,
  type AuthMeQuery,
  type AuthMeQueryVariables,
} from '../generated/graphql';
import { clearSession, selectAuth, sessionEstablished } from '../app/store';
import { LOGIN_WITH_GOOGLE_MUTATION } from '../features/auth/graphql/auth.operations';
import { GoogleIcon } from '../shared/components/GoogleIcon';
import logo from '../assets/logo.svg';
import loginShape from '../assets/login-shape.svg';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface LoginWithGoogleResult {
  loginWithGoogle: {
    token: string;
    user: {
      id: number;
      email: string;
      fullName: string;
      role: string;
    };
  };
}

type LocationState = { from?: { pathname?: string; search?: string; hash?: string } };

const GOOGLE_GSI_SCRIPT_ID = 'google-gsi-client-script';
const GOOGLE_GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Unable to sign in. Please try again.';
}

function getPostLoginPath(role: string, fromPath: string | null): string {
  const normalizedRole = role.trim().toUpperCase();

  const isCoordinatorPath = fromPath?.startsWith('/coordinator/');
  const isCoordinator = normalizedRole === 'COORDINATOR';

  if (fromPath && isCoordinatorPath === isCoordinator) {
    return fromPath;
  }

  return isCoordinator ? '/coordinator/events' : '/volunteer';
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const googleButtonContainerRef = useRef<HTMLDivElement | null>(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const { token, user, status } = useSelector(selectAuth);

  const from = (location.state as LocationState | null)?.from;
  const fromPath = from?.pathname ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : null;

  const handleGoogleCredentialRef = useRef<(credential: string) => Promise<void>>(async () => {});

  handleGoogleCredentialRef.current = async (credential: string) => {
    setAuthError(null);
    setSubmitError(null);
    setGoogleSubmitting(true);

    try {
      const result = await apolloClient.mutate<LoginWithGoogleResult, { idToken: string }>({
        mutation: LOGIN_WITH_GOOGLE_MUTATION,
        variables: { idToken: credential },
      });

      const payload = result.data?.loginWithGoogle;
      if (!payload?.token || !payload.user) {
        setAuthError('Google sign-in failed. Missing session data.');
        return;
      }

      await apolloClient.clearStore().catch(() => undefined);

      dispatch(
        sessionEstablished({
          token: payload.token,
          user: payload.user,
        }),
      );

      navigate(getPostLoginPath(payload.user.role, fromPath), { replace: true });
    } catch (error) {
      setAuthError(getErrorMessage(error));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  useEffect(() => {
    if (!googleClientId) {
      setAuthError('Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID).');
      return;
    }

    const initGoogleClient = () => {
      const idApi = window.google?.accounts?.id;
      const container = googleButtonContainerRef.current;
      if (!idApi || !container) return;

      idApi.initialize({
        client_id: googleClientId,
        callback: (response) => {
          if (!response.credential) {
            setAuthError('Google did not return a valid credential.');
            return;
          }
          void handleGoogleCredentialRef.current(response.credential);
        },
      });

      container.innerHTML = '';
      idApi.renderButton(container, {
        type: 'icon',
        theme: 'outline',
        size: 'large',
        shape: 'circle',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleClient();
      return;
    }

    const existingScript = document.getElementById(
      GOOGLE_GSI_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener('load', initGoogleClient, { once: true });
      return () => {
        existingScript.removeEventListener('load', initGoogleClient);
      };
    }

    const script = document.createElement('script');
    script.id = GOOGLE_GSI_SCRIPT_ID;
    script.src = GOOGLE_GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = initGoogleClient;
    script.onerror = () => {
      setAuthError('Failed to load Google Sign-In script.');
    };

    document.body.appendChild(script);
    return undefined;
  }, [googleClientId]);

  if (token && status === 'hydrating') {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#E2E8E4] px-6">
        <p className="text-sm font-medium text-[#4F6D3A]" role="status" aria-live="polite">
          Checking your session...
        </p>
      </main>
    );
  }

  if (token && user) {
    return <Navigate to={getPostLoginPath(user.role, fromPath)} replace />;
  }

  const busy = isSubmitting || googleSubmitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setSubmitError('Email and password are required.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setAuthError(null);

    try {
      const loginResult = await apolloClient.mutate<LoginMutation, LoginMutationVariables>({
        mutation: LoginDocument,
        variables: { email: trimmedEmail, password },
      });

      const nextToken = loginResult.data?.login.token;
      if (!nextToken) {
        throw new Error('Login failed: missing token.');
      }

      const meResult = await apolloClient.query<AuthMeQuery, AuthMeQueryVariables>({
        query: AuthMeDocument,
        fetchPolicy: 'network-only',
        context: { headers: { Authorization: `Bearer ${nextToken}` } },
      });

      const me = meResult.data.me;
      if (!me) {
        throw new Error('Unable to load your account.');
      }

      await apolloClient.clearStore().catch(() => undefined);

      dispatch(
        sessionEstablished({
          token: nextToken,
          user: { id: me.id, email: me.email, fullName: me.fullName, role: me.role },
        }),
      );

      navigate(getPostLoginPath(me.role, fromPath), { replace: true });
    } catch (error) {
      dispatch(clearSession());
      await apolloClient.clearStore().catch(() => undefined);
      setSubmitError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen w-full bg-[#E2E8E4] lg:grid lg:grid-cols-2">
      <section className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md rounded-3xl bg-white px-6 py-8 shadow-lg sm:px-8">
          <div className="mb-8 text-center">
            <img src={logo} alt="CoordiNet" className="mx-auto mb-4 h-20 w-20 object-contain" />

            <h1 className="text-3xl font-bold text-slate-800">Welcome back</h1>

            <p className="mt-2 text-sm text-slate-500">Log in to continue to CoordiNet</p>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                Email
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                disabled={busy}
                className="h-14 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:opacity-70"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="flex h-14 items-center rounded-xl border border-slate-200 px-4 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  disabled={busy}
                  className="w-full bg-transparent outline-none disabled:opacity-70"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  disabled={busy}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {submitError && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{submitError}</p>
            )}

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600">
                <input type="checkbox" className="h-4 w-4 accent-blue-600" disabled={busy} />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="font-semibold text-[#3D552C] hover:text-[#2F4224] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="h-14 w-full rounded-xl bg-[#3D552C] font-semibold text-white transition hover:bg-[#2F4224] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Logging in...' : 'Log In'}
            </button>

            {authError && (
              <p role="alert" className="text-center text-sm font-medium text-red-700">
                {authError}
              </p>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#3D552C] hover:text-[#2F4224] hover:underline"
            >
              Sign Up
            </Link>
          </p>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">OR</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="flex justify-center">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#B5B5B5] bg-white transition hover:bg-[#F7F8F6]">
              <GoogleIcon className="pointer-events-none h-5 w-5" />
              <div
                ref={googleButtonContainerRef}
                aria-label="Continue with Google"
                className={
                  busy
                    ? 'pointer-events-none absolute inset-0 overflow-hidden rounded-full opacity-0'
                    : 'absolute inset-0 overflow-hidden rounded-full opacity-0'
                }
              />
            </div>
          </div>
        </div>
      </section>

      <aside className="relative hidden overflow-hidden bg-[#E2E8E4] lg:block">
        <svg
          viewBox="0 0 825 1025"
          preserveAspectRatio="xMaxYMin slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <image href={loginShape} width="825" height="1025" preserveAspectRatio="none" />

          <defs>
            <path id="coordiNetCurve" d="M 55 445 C 90 265 21065 500 95" />
          </defs>

          <g transform="translate(50 44) scale(1.25)">
            <text fill="#3D552C" fontFamily="Georgia, serif" fontSize="96" fontWeight="bold">
              <textPath href="#coordiNetCurve">CoordiNet</textPath>
            </text>
          </g>
        </svg>
      </aside>
    </main>
  );
}
export default LoginPage;
