import { useEffect, useRef, useState } from 'react';
import { useCheckInWithQrMutation, type CheckInWithQrMutation } from '@/generated/graphql';
import {
  resolveVolunteerCheckInError,
  type VolunteerCheckInFailure,
} from '../volunteer-check-in.errors';

type CheckInAttendance = CheckInWithQrMutation['checkInWithQR'];

export type VolunteerCheckInState =
  | {
      status: 'CHECKING_IN';
    }
  | {
      status: 'SUCCESS';
      attendance: CheckInAttendance;
    }
  | VolunteerCheckInFailure;

type CheckInRequest = {
  key: string;
  attempt: number;
  promise: Promise<VolunteerCheckInState>;
};

type CheckInResult = {
  key: string;
  attempt: number;
  state: VolunteerCheckInState;
};

const CHECKING_IN_STATE: VolunteerCheckInState = {
  status: 'CHECKING_IN',
};

export function useVolunteerCheckIn(qrToken: string, volunteerId: number) {
  const [checkIn] = useCheckInWithQrMutation({
    fetchPolicy: 'no-cache',
    errorPolicy: 'none',
  });

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<CheckInResult | null>(null);

  const requestRef = useRef<CheckInRequest | null>(null);
  const retryRequestedRef = useRef(false);

  const requestKey = `${volunteerId}:${qrToken}`;

  useEffect(() => {
    let active = true;

    const previousRequest = requestRef.current;

    // Reuse the same request during Strict Mode effect replay.
    if (
      !previousRequest ||
      previousRequest.key !== requestKey ||
      previousRequest.attempt !== attempt
    ) {
      const promise = (async (): Promise<VolunteerCheckInState> => {
        try {
          const response = await checkIn({
            variables: { token: qrToken },
          });

          const attendance = response.data?.checkInWithQR;

          if (
            !attendance ||
            attendance.status !== 'PRESENT' ||
            attendance.volunteerId !== volunteerId
          ) {
            return {
              status: 'ERROR',
              message: 'Unable to confirm your attendance.',
              canRetry: false,
            };
          }

          return {
            status: 'SUCCESS',
            attendance,
          };
        } catch (error: unknown) {
          return resolveVolunteerCheckInError(error);
        }
      })();

      requestRef.current = {
        key: requestKey,
        attempt,
        promise,
      };
    }

    const request = requestRef.current;

    if (request) {
      void request.promise.then((state) => {
        if (!active || requestRef.current !== request) {
          return;
        }

        retryRequestedRef.current = false;

        setResult({
          key: requestKey,
          attempt,
          state,
        });
      });
    }

    return () => {
      active = false;
    };
  }, [attempt, checkIn, qrToken, requestKey, volunteerId]);

  const state =
    result?.key === requestKey && result.attempt === attempt ? result.state : CHECKING_IN_STATE;

  function retry() {
    if (state.status !== 'ERROR' || !state.canRetry || retryRequestedRef.current) {
      return;
    }

    retryRequestedRef.current = true;
    setAttempt((previous) => previous + 1);
  }

  return {
    state,
    retry,
  };
}
