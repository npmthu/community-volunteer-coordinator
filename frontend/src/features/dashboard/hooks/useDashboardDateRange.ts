import { useState } from 'react';

import {
  getDashboardDateRange,
  isValidDashboardRange,
  type DashboardDateRange,
  type DashboardPeriod,
} from '../utils/dashboardDates';

export function useDashboardDateRange() {
  const [period, setPeriod] = useState<DashboardPeriod>('THIS_MONTH');

  const [dateRange, setDateRange] = useState<DashboardDateRange>(() =>
    getDashboardDateRange('THIS_MONTH'),
  );

  function changePeriod(nextPeriod: DashboardPeriod) {
    setPeriod(nextPeriod);

    if (nextPeriod !== 'CUSTOM') {
      setDateRange(getDashboardDateRange(nextPeriod));
    }
  }

  function changeCustomRange(range: DashboardDateRange) {
    if (!isValidDashboardRange(range)) {
      return;
    }

    setPeriod('CUSTOM');
    setDateRange(range);
  }

  return {
    period,
    dateRange,
    changePeriod,
    changeCustomRange,
  };
}
