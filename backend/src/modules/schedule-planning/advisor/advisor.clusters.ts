import type { PlanInput, PlanIssue } from '../planning.types.js';

export interface IssueCluster {
  id: string;
  issues: PlanIssue[];
  shiftIds: number[];
  volunteerIds: number[];
}

export function clusterIssues(input: PlanInput, issues: PlanIssue[]): IssueCluster[] {
  const parent = new Map<string, string>();
  const root = (id: string): string => {
    const value = parent.get(id);
    if (!value) {
      parent.set(id, id);
      return id;
    }
    if (value === id) return id;
    const result = root(value);
    parent.set(id, result);
    return result;
  };
  const union = (a: string, b: string) => {
    const ra = root(a);
    const rb = root(b);
    if (ra !== rb) parent.set([ra, rb].sort()[1], [ra, rb].sort()[0]);
  };
  const shiftsByVolunteer = new Map<number, number[]>();
  for (const schedule of input.schedules) {
    const ids = shiftsByVolunteer.get(schedule.volunteerId) ?? [];
    ids.push(schedule.shiftId);
    shiftsByVolunteer.set(schedule.volunteerId, ids);
  }
  const issueKeys = issues.map((issue, index) => {
    const nodes = [
      ...issue.shiftIds.map((id) => `S${id}`),
      ...issue.volunteerIds.flatMap((id) => [
        `V${id}`,
        ...(shiftsByVolunteer.get(id) ?? []).map((shift) => `S${shift}`),
      ]),
    ].sort();
    const key = `I${index}`;
    parent.set(key, key);
    for (const node of nodes) {
      root(node);
      union(key, node);
    }
    return { issue, key };
  });
  const grouped = new Map<string, PlanIssue[]>();
  for (const { issue, key } of issueKeys) {
    const id = root(key);
    const group = grouped.get(id) ?? [];
    group.push(issue);
    grouped.set(id, group);
  }
  return [...grouped.values()]
    .map((group) => {
      const shiftIds = [...new Set(group.flatMap((issue) => issue.shiftIds))].sort((a, b) => a - b);
      const volunteerIds = [...new Set(group.flatMap((issue) => issue.volunteerIds))].sort(
        (a, b) => a - b,
      );
      for (const volunteerId of volunteerIds)
        for (const shiftId of shiftsByVolunteer.get(volunteerId) ?? [])
          if (!shiftIds.includes(shiftId)) shiftIds.push(shiftId);
      shiftIds.sort((a, b) => a - b);
      return {
        id: `C${shiftIds[0] ?? 0}-${volunteerIds[0] ?? 0}`,
        issues: group,
        shiftIds,
        volunteerIds,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
