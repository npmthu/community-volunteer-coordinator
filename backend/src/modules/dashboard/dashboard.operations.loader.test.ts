import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';

import { createDashboardService } from './dashboard.service.js';
import type { createDashboardRepository } from './dashboard.repository.js';

type Repository = ReturnType<typeof createDashboardRepository>;

const input = {
  startDate: '2026-01-01',
  endDate: '2026-12-31',
};

function setup() {
  const getOperationsShiftData = vi.fn().mockResolvedValue([]);

  const repository = {
    getOperationsShiftData,
  } as unknown as Repository;

  const service = createDashboardService({} as PrismaClient, repository);

  return {
    service,
    getOperationsShiftData,
  };
}

describe('Shared Operations Loader', () => {
  it('loads shift data only once for all four operations', async () => {
    const { service, getOperationsShiftData } = setup();

    const loader = service.createOperationsLoader(1, input);

    expect(getOperationsShiftData).not.toHaveBeenCalled();

    await Promise.all([
      loader.summary(),
      loader.trends(),
      loader.weeklyActivityHeatmap(),
      loader.attentionRequired(5),
    ]);

    expect(getOperationsShiftData).toHaveBeenCalledTimes(1);
  });

  it('isolates data between different coordinators', async () => {
    const { service, getOperationsShiftData } = setup();

    const loaderA = service.createOperationsLoader(1, input);
    const loaderB = service.createOperationsLoader(2, input);

    await Promise.all([loaderA.summary(), loaderB.summary()]);

    expect(getOperationsShiftData).toHaveBeenCalledTimes(2);

    expect(getOperationsShiftData).toHaveBeenCalledWith(1, expect.any(Object));

    expect(getOperationsShiftData).toHaveBeenCalledWith(2, expect.any(Object));
  });

  it('isolates data between different date ranges', async () => {
    const { service, getOperationsShiftData } = setup();

    const loaderA = service.createOperationsLoader(1, {
      startDate: '2026-01-01',
      endDate: '2026-01-31',
    });

    const loaderB = service.createOperationsLoader(1, {
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });

    await Promise.all([loaderA.summary(), loaderB.summary()]);

    expect(getOperationsShiftData).toHaveBeenCalledTimes(2);

    expect(getOperationsShiftData).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        startDate: new Date('2026-01-01T00:00:00Z'),
      }),
    );

    expect(getOperationsShiftData).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        startDate: new Date('2026-02-01T00:00:00Z'),
      }),
    );
  });
});
