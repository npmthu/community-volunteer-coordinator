import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import { usePlanEventScheduleQuery } from '@/generated/graphql';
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
                Check staffing for upcoming shifts. This preview leaves assignments unchanged.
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
              plan={data?.planEventSchedule}
              loading={loading}
              error={error?.message}
            />
          </div>
          <footer className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4 sm:px-7">
            <Button variant="outline" onClick={refresh} disabled={loading}>
              {error ? 'Retry' : 'Refresh plan'}
            </Button>
            <Button onClick={onClose}>Done</Button>
          </footer>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
