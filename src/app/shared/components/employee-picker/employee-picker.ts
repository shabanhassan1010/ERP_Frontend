import { Component, computed, input, inject, model, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { DEFAULT_EMPLOYEE_FILTERS, Employee } from '../../../core/models/employee.model';
import { EmployeeService } from '../../../core/services/employee.service';
import { RichText } from '../rich-text/rich-text';

// Choose one active employee: somebody without a login, or with [companyId] somebody who can become the owner
// of that company. A search and not a dropdown: a whole company can be in this list, and a dropdown holds only 100.
@Component({
  selector: 'app-employee-picker',
  imports: [RichText],
  templateUrl: './employee-picker.html',
  styleUrl: './employee-picker.css',
})
export class EmployeePicker implements OnInit {
  chosen = model<Employee | null>(null);
  missing = input(false); // the form was sent without a choice
  disabled = input(false);
  companyId = input<number | null>(null); // null = everybody without a login

  private employeeService = inject(EmployeeService);

  readonly t = texts;
  readonly nameOf = nameOf;

  words = computed(() => {
    const { users, owner, common } = texts();
    return this.companyId() === null
      ? { legend: common.employee, noMatch: users.pickerNoMatch, nobody: users.pickerNobody, more: users.pickerMore }
      : { legend: owner.newOwner, noMatch: owner.noMatch, nobody: owner.nobody, more: owner.more };
  });

  search = signal('');
  employees = signal<Employee[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  private typed = new Subject<string>();
  private request?: Subscription;

  constructor() {
    // One request when the person stops typing, not one for each letter.
    this.typed.pipe(debounceTime(350), takeUntilDestroyed()).subscribe((search) => {
      this.search.set(search);
      this.load();
    });
  }

  ngOnInit(): void {
    this.load();
  }

  onSearch(text: string): void {
    this.typed.next(text);
  }

  // After the server refused the choice: somebody else may have been faster.
  // An employee who is not in the list any more can't stay chosen.
  reload(): void {
    this.load(() => {
      const id = this.chosen()?.employeeId;
      if (id && !this.employees().some((employee) => employee.employeeId === id)) this.chosen.set(null);
    });
  }

  load(done?: () => void): void {
    this.request?.unsubscribe(); // a slow old answer must not replace a newer one
    this.loading.set(true);
    this.errorMessage.set('');

    const companyId = this.companyId();
    const who = companyId === null ? { hasLogin: 'false' as const } : { companyId: companyId.toString() };
    this.request = this.employeeService
      .getPage({ ...DEFAULT_EMPLOYEE_FILTERS, isActive: 'true', ...who, search: this.search() })
      .subscribe({
        next: (page) => {
          // The owner of today can't become the owner.
          const items = companyId === null ? page.items : page.items.filter(({ positionLevel }) => positionLevel !== 'Owner');
          this.employees.set(items);
          this.totalCount.set(page.totalCount - (page.items.length - items.length));
          this.loading.set(false);
          done?.();
        },
        error: (error) => {
          this.employees.set([]);
          this.errorMessage.set(errorText(error));
          this.loading.set(false);
        },
      });
  }
}
