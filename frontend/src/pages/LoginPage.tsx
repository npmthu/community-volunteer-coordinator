import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@apollo/client';
import { Camera, Eye, EyeOff } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';

import logo from '../assets/logo.svg';
import loginShape from '../assets/login-shape.svg';
import { setCredentials, type UserRole } from '../app/store';
import { LOGIN_WITH_GOOGLE_MUTATION } from '../features/auth/graphql/auth.operations';
import { GoogleIcon } from '../shared/components/GoogleIcon';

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
      role: UserRole;
    };
  };
}

interface LocationState {
  from?: {
    pathname?: string;
  };
}

const GOOGLE_GSI_SCRIPT_ID = 'google-gsi-client-script';
const GOOGLE_GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const googleButtonContainerRef = useRef<HTMLDivElement | null>(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

  const [loginWithGoogle, { loading: googleSubmitting }] = useMutation<LoginWithGoogleResult>(
    LOGIN_WITH_GOOGLE_MUTATION,
  );

  const handleGoogleCredentialRef = useRef<(credential: string) => Promise<void>>(async () => {});

  handleGoogleCredentialRef.current = async (credential: string) => {
    setAuthError(null);
    try {
      const { data } = await loginWithGoogle({
        variables: { idToken: credential },
      });

      const payload = data?.loginWithGoogle;
      if (!payload?.token || !payload.user) {
        setAuthError('Google sign-in failed. Missing session data.');
        return;
      }

      dispatch(
        setCredentials({
          token: payload.token,
          user: payload.user,
        }),
      );

      const state = location.state as LocationState | null;
      const fromPath = state?.from?.pathname;
      const defaultPath = payload.user.role === 'COORDINATOR' ? '/coordinator/events' : '/events';

      navigate(fromPath || defaultPath, { replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setAuthError(message);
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

  return (
    <main className="min-h-[100dvh] w-screen bg-[#E2E8E4] lg:grid lg:h-dvh lg:grid-cols-2">
      {/* LEFT PANEL */}
      <section className="flex min-h-[100dvh] flex-col px-5 py-5 sm:px-10 sm:py-6 lg:h-dvh lg:min-h-0 lg:px-[clamp(2rem,3.75vw,3.375rem)] lg:py-[clamp(1rem,2.5vh,1.75rem)]">
        <div className="mx-auto flex w-full max-w-[516px] flex-1 flex-col">
          {/* Logo */}
          <div className="flex justify-center">
            <img
              src={logo}
              alt="CoordiNet"
              className="h-24 w-24 object-contain sm:h-28 sm:w-28 lg:h-[clamp(5.5rem,14vh,8.5rem)] lg:w-[clamp(5.5rem,14vh,8.5rem)]"
            />
          </div>

          {/* Welcome */}
          <h1 className="mb-5 mt-1 text-center font-serif text-3xl font-medium text-[#637067] sm:mb-7 sm:text-4xl lg:mb-[clamp(.75rem,2vh,1.5rem)] lg:mt-[clamp(.25rem,1vh,.75rem)] lg:text-[clamp(1.75rem,5.2vh,2.5rem)]">
            WELCOME
          </h1>

          {/* Login form */}
          <form onSubmit={(event) => event.preventDefault()} className="w-full">
            {/* Email */}
            <div className="mb-4 sm:mb-5 lg:mb-[clamp(.75rem,2.2vh,1.5rem)]">
              <label
                htmlFor="email"
                className="mb-2 block pl-3 text-base font-semibold text-[#4F6D3A] sm:text-lg lg:mb-[clamp(.375rem,1vh,.75rem)] lg:text-[clamp(1rem,2.3vh,1.25rem)]"
              >
                Email
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className="h-16 w-full rounded-full border border-transparent bg-white px-6 text-base text-[#3D552C] outline-none focus:border-[#4F6D3A] focus:ring-2 focus:ring-[#4F6D3A]/20 sm:h-[72px] sm:px-7 sm:text-lg lg:h-[clamp(3.5rem,9vh,5.25rem)] lg:px-[clamp(1.5rem,2.2vw,2rem)]"
              />
            </div>

            {/* Password */}
            <div className="mb-4 sm:mb-5 lg:mb-[clamp(.75rem,2.2vh,1.5rem)]">
              <label
                htmlFor="password"
                className="mb-2 block pl-3 text-base font-semibold text-[#4F6D3A] sm:text-lg lg:mb-[clamp(.375rem,1vh,.75rem)] lg:text-[clamp(1rem,2.3vh,1.25rem)]"
              >
                Password
              </label>

              <div className="flex h-16 items-center rounded-full bg-white px-6 sm:h-[72px] sm:px-7 lg:h-[clamp(3.5rem,9vh,5.25rem)] lg:px-[clamp(1.5rem,2.2vw,2rem)]">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="h-full w-full bg-transparent text-lg text-[#3D552C] outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="ml-3 shrink-0 text-black"
                >
                  {showPassword ? <Eye className="h-6 w-6" /> : <EyeOff className="h-6 w-6" />}
                </button>
              </div>
            </div>

            {/* Remember me / Forgot password */}
            <div className="mb-4 flex items-center justify-between gap-3 px-1 sm:mb-5 sm:px-0 lg:mb-[clamp(.75rem,1.5vh,1.25rem)]">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#4F6D3A] sm:gap-3 sm:text-base lg:text-[clamp(.875rem,2vh,1.125rem)]">
                <input
                  type="checkbox"
                  name="remember"
                  className="h-6 w-6 rounded border border-[#4F6D3A] accent-[#4F6D3A]"
                />
                Remember me
              </label>

              <button
                type="button"
                className="text-sm font-medium text-[#4F6D3A] hover:underline sm:text-base lg:text-[clamp(.875rem,2vh,1.125rem)]"
              >
                Forgot Password?
              </button>
            </div>

            {/* Sign up / Sign in */}
            <div className="flex items-center justify-center gap-3 sm:gap-4 lg:gap-6">
              <button
                type="button"
                className="h-14 flex-1 rounded-full bg-white text-lg font-semibold text-[#4F6D3A] shadow-md transition hover:bg-[#F7F8F6] sm:h-16 sm:text-xl lg:h-[clamp(3.5rem,8vh,4.875rem)] lg:text-[clamp(1.125rem,3.1vh,1.5rem)]"
              >
                Sign up
              </button>

              <button
                type="submit"
                className="h-14 flex-1 rounded-full bg-[#4F6D3A] text-lg font-semibold text-white shadow-md transition hover:bg-[#3D552C] sm:h-16 sm:text-xl lg:h-[clamp(3.5rem,8vh,4.875rem)] lg:text-[clamp(1.125rem,3.1vh,1.5rem)]"
              >
                Sign in
              </button>
            </div>

            {authError && (
              <p role="alert" className="mt-3 text-center text-sm font-medium text-red-700">
                {authError}
              </p>
            )}
          </form>

          {/* Social icons */}
          <div className="mt-4 flex justify-center gap-4 sm:mt-5 lg:mt-[clamp(.5rem,1.8vh,1.25rem)]">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#B5B5B5] bg-white text-black transition hover:bg-[#F7F8F6] lg:h-[clamp(2.5rem,6.2vh,3rem)] lg:w-[clamp(2.5rem,6.2vh,3rem)]">
              <GoogleIcon className="pointer-events-none h-5 w-5" />
              <div
                ref={googleButtonContainerRef}
                aria-label="Google"
                className={
                  googleSubmitting
                    ? 'pointer-events-none absolute inset-0 overflow-hidden rounded-full opacity-0'
                    : 'absolute inset-0 overflow-hidden rounded-full opacity-0'
                }
              />
            </div>

            <button
              type="button"
              aria-label="Facebook"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[#B5B5B5] bg-white text-2xl font-bold text-black lg:h-[clamp(2.5rem,6.2vh,3rem)] lg:w-[clamp(2.5rem,6.2vh,3rem)]"
            >
              f
            </button>

            <button
              type="button"
              aria-label="Instagram"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[#B5B5B5] bg-white text-black lg:h-[clamp(2.5rem,6.2vh,3rem)] lg:w-[clamp(2.5rem,6.2vh,3rem)]"
            >
              <Camera className="h-6 w-6 lg:h-[clamp(1.25rem,3vh,1.5rem)] lg:w-[clamp(1.25rem,3vh,1.5rem)]" />
            </button>
          </div>
        </div>

        {/* Footer */}
        <footer className="mx-auto mt-5 w-full max-w-[516px] text-center font-serif text-sm font-semibold text-[#637067] sm:mt-6 sm:text-base lg:mt-auto lg:pt-[clamp(.5rem,1.5vh,1rem)] lg:text-[clamp(.875rem,1.8vh,1rem)]">
          <a href="#" className="hover:underline">
            Privacy Policy
          </a>
          <span className="mx-4">•</span>
          <a href="#" className="hover:underline">
            Terms &amp; Conditions
          </a>
        </footer>
      </section>

      {/* RIGHT PANEL */}
      <aside className="relative hidden min-h-0 overflow-hidden bg-[#E2E8E4] lg:block lg:h-dvh">
        <svg
          viewBox="0 0 825 1025"
          preserveAspectRatio="xMaxYMin slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <image
            href={loginShape}
            x="0"
            y="0"
            width="825"
            height="1025"
            preserveAspectRatio="none"
          />

          <defs>
            <path id="coordiNetCurve" d="M 55 445 C 90 265 21065 500 95" />
          </defs>

          <g transform="translate(50 44) scale(1.25)">
            <text
              fill="#3D552C"
              fontFamily="Georgia, serif"
              fontSize="96"
              fontWeight="bold"
              letterSpacing="-2"
            >
              <textPath href="#coordiNetCurve">CoordiNet</textPath>
            </text>
          </g>
        </svg>
      </aside>
    </main>
  );
}
