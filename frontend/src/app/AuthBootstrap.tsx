import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { apolloClient } from '../lib/apollo-client';
import {
  GetCurrentUserDocument,
  type GetCurrentUserQuery,
  type GetCurrentUserQueryVariables,
} from '../generated/graphql';
import {
  authError,
  authHydrationStarted,
  clearSession,
  selectAuth,
  userHydrated,
  type AuthUser,
} from './store';

function toAuthUser(me: NonNullable<GetCurrentUserQuery['me']>): AuthUser {
  return {
    id: me.id,
    role: me.role,
    email: me.email,
    fullName: me.fullName,
    phone: me.phone,
    avatarUrl: me.avatarUrl,
  };
}

export function AuthBootstrap() {
  const dispatch = useDispatch();
  const { token, user, status } = useSelector(selectAuth);
  const inflightTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) {
      inflightTokenRef.current = null;
      if (status !== 'anonymous' || user) {
        dispatch(clearSession());
      }
      return;
    }

    // Session already hydrated for this token.
    if (user && status === 'authenticated') {
      inflightTokenRef.current = token;
      return;
    }

    if (inflightTokenRef.current === token) return;
    inflightTokenRef.current = token;

    let cancelled = false;
    dispatch(authHydrationStarted());

    void apolloClient
      .query<GetCurrentUserQuery, GetCurrentUserQueryVariables>({
        query: GetCurrentUserDocument,
        fetchPolicy: 'network-only',
      })
      .then(({ data }) => {
        if (cancelled) return;
        if (!data.me) {
          dispatch(clearSession());
          void apolloClient.clearStore();
          return;
        }
        dispatch(userHydrated(toAuthUser(data.me)));
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : 'Unable to restore session.';
        dispatch(authError(message));
        dispatch(clearSession());
        void apolloClient.clearStore();
      });

    return () => {
      cancelled = true;
      // Allow StrictMode remount / token changes to retry bootstrap.
      if (inflightTokenRef.current === token) {
        inflightTokenRef.current = null;
      }
    };
  }, [dispatch, status, token, user]);

  return null;
}
