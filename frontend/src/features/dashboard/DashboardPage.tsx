import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/shared/components/Button';

import { DashboardHeader } from './components/DashboardHeader';
import { DashboardDateFilter } from './components/DashboardDateFilter';

import { useDashboardDateRange } from './hooks/useDashboardDateRange';

import { OverviewDashboard } from './overview/OverviewDashboard';
import { VolunteersDashboard } from './volunteers/VolunteersDashboard';
import { OperationsDashboard } from './operations/OperationsDashboard';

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
          <Button asChild variant="ghost" className="text-primary">
            <Link to="/coordinator/homepage">
              <ArrowLeft />
              Back to Home
            </Link>
          </Button>

          <DashboardDateFilter
            period={period}
            dateRange={dateRange}
            onPeriodChange={changePeriod}
            onCustomRangeChange={changeCustomRange}
          />
        </div>

        <div
          role="group"
          aria-label="Dashboard sections"
          className="flex items-center gap-6 border-b border-border"
        >
          {tabs.map((tab) => (
            <Button
              key={tab}
              type="button"
              variant="ghost"
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`h-10 rounded-none border-b-2 px-3 shadow-none hover:bg-transparent ${
                activeTab === tab
                  ? 'border-primary font-semibold text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </Button>
          ))}
        </div>

        {activeTab === 'Overview' && <OverviewDashboard dateRange={dateRange} />}

        {activeTab === 'Volunteers' && <VolunteersDashboard dateRange={dateRange} />}

        {activeTab === 'Operations' && <OperationsDashboard dateRange={dateRange} />}
      </main>
    </div>
  );
}
