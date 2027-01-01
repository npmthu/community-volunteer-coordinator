import { useState } from 'react';
import { FilterTabs } from '@/shared/components/filter';
import {} from 'lucide-react';
import {} from 'react-router-dom';

import { Button } from '@/shared/components/button';

import { DashboardHeader } from '../../features/dashboard/components/DashboardHeader';
import { DashboardDateFilter } from '../../features/dashboard/components/DashboardDateFilter';

import { useDashboardDateRange } from '../../features/dashboard/hooks/useDashboardDateRange';

import { OverviewDashboard } from '../../features/dashboard/overview/OverviewDashboard';
import { VolunteersDashboard } from '../../features/dashboard/volunteers/VolunteersDashboard';
import { OperationsDashboard } from '../../features/dashboard/operations/OperationsDashboard';

const tabs = ['Overview', 'Volunteers', 'Operations'] as const;

type DashboardTab = (typeof tabs)[number];

export function DashboardPage() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('Overview');

  const { period, dateRange, changePeriod, changeCustomRange } = useDashboardDateRange();

  return (
    <div className="coordinator-theme min-h-screen bg-background text-foreground">
      <DashboardHeader />

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <Button asChild variant="ghost" className="text-primary"></Button>

          <DashboardDateFilter
            period={period}
            dateRange={dateRange}
            onPeriodChange={changePeriod}
            onCustomRangeChange={changeCustomRange}
          />
        </div>

        <FilterTabs
          ariaLabel="Dashboard sections"
          value={activeTab}
          onChange={setActiveTab}
          items={tabs.map((tab) => ({ value: tab, label: tab }))}
          className="font-sans"
        />

        {activeTab === 'Overview' && <OverviewDashboard dateRange={dateRange} />}

        {activeTab === 'Volunteers' && <VolunteersDashboard dateRange={dateRange} />}

        {activeTab === 'Operations' && <OperationsDashboard dateRange={dateRange} />}
      </main>
    </div>
  );
}
