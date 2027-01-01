import { useState } from 'react';
import { scheduleError } from '@/features/schedules/scheduleError';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import {
  GetShiftsDocument,
  usePlanEventScheduleQuery,
  usePromoteFromWaitlistMutation,
} from '@/generated/graphql';
import { Button } from '@/shared/components/button';
import { PlanSchedulesDrawerView } from './PlanSchedulesDrawerView';

type Props = {
  eventId: number;
  onClose: () => void;
};

export function PlanSchedulesDrawer({ eventId, onClose }: Props) {
  const { data, loading, error, refetch } = usePlanEventScheduleQuery({
    variables: { eventId },
    fetchPolicy: 'no-cache',
    notifyOnNetworkStatusChange: true,
  });

  const [promote] = usePromoteFromWaitlistMutation();
  const [promoting, setPromoting] = useState<number | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  async function handlePromote(shiftId: number, volunteerId: number) {
    if (promoting !== null) return;
    setPromoting(volunteerId);
    setMessage(null);
    try {
      await promote({
        variables: { shiftId, volunteerId },
        refetchQueries: [{ query: GetShiftsDocument, variables: { eventId } }],
      });
      setMessage({ error: false, text: 'Volunteer assigned.' });
      await refresh();
    } catch (err) {
      setMessage({ error: true, text: scheduleError(err, 'Unable to promote this volunteer.') });
    } finally {
      setPromoting(null);
    }
  }

  async function refresh() {
    try {
      await refetch();
    } catch {
      // Apollo exposes the request error to the view below.
    }
  }

  return (
    <Dialog open onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/40" aria-hidden="true" />
      <div className="fixed inset-0 flex justify-end">
        <DialogPanel className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
          <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-7">
            <div>
              <DialogTitle className="text-xl font-bold text-[#365b35]">Plan schedules</DialogTitle>
              <p className="mt-1 text-sm text-slate-600">
                Review coverage for upcoming shifts. Promote assigns one volunteer immediately.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close schedule planning"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
            <PlanSchedulesDrawerView
              onPromote={handlePromote}
              promoting={promoting}
              plan={data?.planEventSchedule}
              loading={loading}
              error={error?.message}
            />
          </div>
          {message && (
            <p
              role={message.error ? 'alert' : 'status'}
              className={`px-5 py-2 text-sm ${message.error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-900'}`}
            >
              {message.text}
            </p>
          )}
          <footer className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4 sm:px-7">
            <Button
              variant="outline"
              onClick={() => {
                setMessage(null);
                void refresh();
              }}
              disabled={loading || promoting !== null}
            >
              {error ? 'Retry' : 'Refresh plan'}
            </Button>
            <Button onClick={onClose}>Done</Button>
          </footer>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
