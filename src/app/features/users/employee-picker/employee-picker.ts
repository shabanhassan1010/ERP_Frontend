import { Component, input, inject, model, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { DEFAULT_EMPLOYEE_FILTERS, Employee } from '../../../core/models/employee.model';
import { EmployeeService } from '../../../core/services/employee.service';
import { RichText } from '../../../shared/components/rich-text/rich-text';

// Choose one active employee who has no login yet. A search and not a dropdown: at the first setup
// everybody in the company is in this list, and a dropdown can hold only 100.
@Component({
  selector: 'app-employee-picker',
  imports: [RichText],
  templateUrl: './employee-picker.html',
  styleUrl: './employee-picker.css',
})
export class EmployeePicker implements OnInit {
  chosen = model<Employee | null>(null);
  missing = input(false); // the form was sent without a choice

  private employeeService = inject(EmployeeService);

  readonly t = texts;
  readonly nameOf = nameOf;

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

    this.request = this.employeeService
      .getPage({ ...DEFAULT_EMPLOYEE_FILTERS, isActive: 'true', hasLogin: 'false', search: this.search() })
      .subscribe({
        next: (page) => {
          this.employees.set(page.items);
          this.totalCount.set(page.totalCount);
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
