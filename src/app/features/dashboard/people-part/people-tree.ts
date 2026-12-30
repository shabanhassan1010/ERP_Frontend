import { POSITION_LEVELS } from '../../../core/models/job-title.model';
import { TeamMember } from '../../../core/models/dashboard.model';

export interface PersonRow extends TeamMember {
  depth: number; // 0 = nobody in this list is above them
}

// Everybody comes under their own manager. A manager who is not in the list (the owner, or somebody in
// another department) is not drawn, so that person is at the top.
export function peopleTree(people: TeamMember[]): PersonRow[] {
  const ids = new Set(people.map((person) => person.employeeId));
  const under = new Map<number | null, TeamMember[]>();

  for (const person of people) {
    const manager = person.managerEmployeeId;
    const key = manager !== null && ids.has(manager) ? manager : null;
    under.set(key, [...(under.get(key) ?? []), person]);
  }

  const rows: PersonRow[] = [];
  const added = new Set<number>();
  const add = (person: TeamMember, depth: number): void => {
    if (added.has(person.employeeId)) return;
    added.add(person.employeeId);
    rows.push({ ...person, depth });
    byPosition(under.get(person.employeeId) ?? []).forEach((report) => add(report, depth + 1));
  };

  byPosition(under.get(null) ?? []).forEach((person) => add(person, 0));
  people.forEach((person) => add(person, 0)); // two people above each other are wrong data, but nobody may disappear
  return rows;
}

// Supervisors before their colleagues without a team. The rest stays in the order of the server.
const byPosition = (people: TeamMember[]): TeamMember[] =>
  [...people].sort((a, b) => POSITION_LEVELS.indexOf(a.positionLevel) - POSITION_LEVELS.indexOf(b.positionLevel));
