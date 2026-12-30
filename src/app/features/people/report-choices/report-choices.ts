import { Component, computed, input, model } from '@angular/core';
import { nameOf, personText, texts } from '../../../core/i18n/language';
import { Employee, PossibleManager, ReportChoice, ReportToMove } from '../../../core/models/employee.model';
import { pickManager } from '../manager-field/manager-field';

// Who each person reports to after the dialog: employeeId → managerId. '' = nobody chosen yet.
export type Choices = Record<number, string>;

// The people under an employee who changes position or leaves, each with the managers that fit.
@Component({
  selector: 'app-report-choices',
  templateUrl: './report-choices.html',
  styleUrl: './report-choices.css',
})
export class ReportChoices {
  readonly t = texts;
  readonly nameOf = nameOf;
  readonly personText = personText;

  employee = input.required<Employee>(); // the person they report to today
  reports = input.required<ReportToMove[]>();
  choices = model.required<Choices>();
  disabled = input(false);
  showMissing = input(false); // Save was pressed, so the empty lists turn red

  // The people that HR really has to choose for.
  private toChoose = computed(() => this.reports().filter((report) => report.possibleManagers.length > 1));

  // One list for everybody, when two or more people have the same names to choose from.
  sharedManagers = computed<PossibleManager[]>(() => {
    const lists = this.toChoose().map((report) => report.possibleManagers);
    const names = (list: PossibleManager[]) => list.map((manager) => manager.employeeId).sort().join();
    return lists.length > 1 && lists.every((list) => names(list) === names(lists[0])) ? lists[0] : [];
  });

  // The person who is chosen for all of them now, or '' when they differ.
  sharedChoice = computed(() => {
    const chosen = new Set(this.toChoose().map((report) => this.choices()[report.employeeId]));
    return chosen.size === 1 ? [...chosen][0] : '';
  });

  chooseFor(employeeId: number, managerId: string): void {
    this.choices.update((choices) => ({ ...choices, [employeeId]: managerId }));
  }

  chooseForAll(managerId: string): void {
    for (const report of this.toChoose()) this.chooseFor(report.employeeId, managerId);
  }
}

// One name is chosen for HR. What HR chose before stays when it still fits.
export function pickManagers(reports: ReportToMove[], before: Choices = {}): Choices {
  return Object.fromEntries(
    reports.map((report) => [report.employeeId, pickManager(report.possibleManagers, before[report.employeeId])]),
  );
}

// The id of the first list where nobody is chosen, to put the focus there.
export function firstEmptyList(reports: ReportToMove[], choices: Choices): string | null {
  const report = reports.find(({ employeeId }) => !choices[employeeId]);
  return report ? `report-${report.employeeId}` : null;
}

// Also the people with one name: when that changed meanwhile, the server refuses it
// and does not save something that HR never saw.
export function toRequest(reports: ReportToMove[], choices: Choices): ReportChoice[] {
  return reports.map(({ employeeId }) => ({ employeeId, managerEmployeeId: +choices[employeeId] }));
}
