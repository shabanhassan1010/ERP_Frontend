import { booleanAttribute, Component, computed, input } from '@angular/core';
import { dateText, texts } from '../../../core/i18n/language';
import { People } from '../../../core/models/dashboard.model';
import { Bar, BarChart } from '../charts/bar-chart';
import { Figure, Figures } from '../figures/figures';
import { peopleTree } from './people-tree';

// The people of a department or of a team: who is under whom, who joined, who left and who moved.
@Component({
  selector: 'app-people-part',
  imports: [BarChart, Figures],
  templateUrl: './people-part.html',
  styleUrl: './people-part.css',
})
export class PeoplePart {
  readonly t = texts;
  readonly dateText = dateText;

  part = input.required<People>();
  // For a department: the person at the top reports to somebody outside the list. In a team that is always yourself.
  showTopManager = input(false, { transform: booleanAttribute });

  rows = computed(() => peopleTree(this.part().people));

  // The length of the lists, so the numbers and the names always say the same.
  figures = computed<Figure[]>(() => [
    { icon: 'people', label: texts().dashboard.people, value: this.part().people.length },
    { icon: 'joined', label: texts().dashboard.joinedThisMonth, value: this.part().joined.length },
    { icon: 'left', label: texts().dashboard.leftThisMonth, value: this.part().left.length },
  ]);

  // A chart needs something to compare: more than one bar, and not only bars of one person.
  charts = computed(() =>
    [
      { title: texts().dashboard.byJobTitle, bars: this.byJobTitle() },
      { title: texts().dashboard.directReports, bars: this.byManager() },
    ].filter((chart) => chart.bars.length > 1 && chart.bars.some((bar) => bar.value > 1)),
  );

  private byJobTitle(): Bar[] {
    const count = new Map<string, number>();
    for (const { jobTitleName } of this.part().people) count.set(jobTitleName, (count.get(jobTitleName) ?? 0) + 1);
    return [...count].map(([label, value]) => ({ id: label, label, value }));
  }

  // Only the people who report to them directly. The table below shows every level.
  private byManager(): Bar[] {
    const { people } = this.part();
    return people
      .map((manager) => ({
        id: manager.employeeId,
        label: manager.nameEn,
        value: people.filter((person) => person.managerEmployeeId === manager.employeeId).length,
      }))
      .filter((bar) => bar.value > 0);
  }

  // A list of people who moved is only there when somebody did.
  changes = computed(() => [
    { title: texts().dashboard.joinedThisMonth, people: this.part().joined, none: texts().dashboard.nobodyJoined },
    { title: texts().dashboard.leftThisMonth, people: this.part().left, none: texts().dashboard.nobodyLeft },
    ...[
      { title: texts().dashboard.movedInThisMonth, people: this.part().movedIn ?? [], none: '' },
      { title: texts().dashboard.movedOutThisMonth, people: this.part().movedOut ?? [], none: '' },
    ].filter((change) => change.people.length > 0),
  ]);
}
