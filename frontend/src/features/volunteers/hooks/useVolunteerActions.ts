import { useEffect, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import {
  GetMyVolunteersDocument,
  GetAllVolunteersDocument,
  GetVolunteerFilterOptionsDocument,
  useCreateVolunteerMutation,
  useAddExistingVolunteerMutation,
  useRemoveVolunteerMutation,
  type CreateVolunteerInput,
} from '@/generated/graphql';

interface VolunteerActionNotice {
  type: 'success' | 'warning' | 'error';
  message: string;
  persistent?: boolean;
}

export function useVolunteerActions() {
  const client = useApolloClient();

  const [createMutation] = useCreateVolunteerMutation();
  const [addMutation] = useAddExistingVolunteerMutation();
  const [removeMutation] = useRemoveVolunteerMutation();

  const [isPending, setIsPending] = useState(false);
  const [notice, setNotice] = useState<VolunteerActionNotice | null>(null);

  const pendingRef = useRef(false);

  useEffect(() => {
    if (!notice || notice.persistent) return;

    const timer = window.setTimeout(
      () => {
        setNotice(null);
      },
      notice.type === 'success' ? 3000 : 5000,
    );

    return () => window.clearTimeout(timer);
  }, [notice]);

  async function runAction(action: () => Promise<VolunteerActionNotice>, refreshFilters = false) {
    if (pendingRef.current) {
      throw new Error('Another operation is in progress.');
    }

    pendingRef.current = true;
    setIsPending(true);
    setNotice(null);

    try {
      const result = await action();

      try {
        await client.refetchQueries({
          include: [
            GetMyVolunteersDocument,
            GetAllVolunteersDocument,
            ...(refreshFilters ? [GetVolunteerFilterOptionsDocument] : []),
          ],
        });

        setNotice(result);
      } catch {
        setNotice({
          type: 'warning',
          message: `${result.message} Unable to refresh the list. Please reload.`,
        });
      }
    } finally {
      pendingRef.current = false;
      setIsPending(false);
    }
  }

  async function createVolunteer(input: CreateVolunteerInput) {
    await runAction(async () => {
      const { data } = await createMutation({
        variables: { input },
      });

      const result = data?.createVolunteer;

      if (!result?.success) {
        throw new Error(result?.message || 'Unable to create volunteer.');
      }

      return {
        type: result.emailSent === false ? 'warning' : 'success',
        message:
          result.emailSent === false
            ? 'Volunteer created successfully, but the verification email could not be sent.'
            : result.message,
      };
    }, true);
  }

  async function addVolunteer(volunteerId: number) {
    await runAction(async () => {
      const { data } = await addMutation({
        variables: { volunteerId },
      });

      const result = data?.addExistingVolunteer;

      if (!result?.success) {
        throw new Error(result?.message || 'Unable to add volunteer.');
      }

      return {
        type: 'success',
        message: result.message,
      };
    });
  }

  async function removeVolunteer(volunteerId: number) {
    await runAction(async () => {
      const { data } = await removeMutation({
        variables: { volunteerId },
      });

      const result = data?.removeVolunteer;

      if (!result?.success) {
        throw new Error(result?.message || 'Unable to remove volunteer.');
      }

      return {
        type: 'success',
        message: result.stillInMyVolunteers
          ? 'Direct relationship removed. The volunteer remains in My Volunteers due to existing schedule assignments.'
          : result.message,
      };
    });
  }

  function reportError(error: unknown, persistent = false) {
    setNotice({
      type: 'error',
      persistent,
      message: error instanceof Error ? error.message : 'The operation failed. Please try again.',
    });
  }

  function clearNotice() {
    setNotice(null);
  }

  return {
    createVolunteer,
    addVolunteer,
    removeVolunteer,
    isPending,
    notice,
    reportError,
    clearNotice,
  };
}
