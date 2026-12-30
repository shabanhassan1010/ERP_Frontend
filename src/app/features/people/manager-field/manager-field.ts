import { Component, input, model } from '@angular/core';
import { personText, texts } from '../../../core/i18n/language';
import { PossibleManager } from '../../../core/models/employee.model';

// "Reports to" in the dialogs that change who somebody reports to. One name: nothing to choose.
@Component({
  selector: 'app-manager-field',
  templateUrl: './manager-field.html',
})
export class ManagerField {
  readonly t = texts;
  readonly personText = personText;

  managers = input.required<PossibleManager[]>();
  managerId = model.required<string>(); // '' = nobody chosen yet
  disabled = input(false);
  showMissing = input(false); // Save was pressed, so an empty list turns red
}

// The only name, or the one chosen before when it still fits, or '' = HR has to choose.
export function pickManager(managers: PossibleManager[], before = ''): string {
  if (managers.length === 1) return managers[0].employeeId.toString();
  return managers.some((manager) => manager.employeeId.toString() === before) ? before : '';
}
