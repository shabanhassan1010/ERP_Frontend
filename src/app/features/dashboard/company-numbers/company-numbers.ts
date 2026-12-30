import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { texts } from '../../../core/i18n/language';
import { CompanyNumbers } from '../../../core/models/dashboard.model';
import { Figure, Figures } from '../figures/figures';

// Companies with their departments. HR and an owner see the same part, about other companies.
@Component({
  selector: 'app-company-numbers',
  imports: [Figures, RouterLink],
  templateUrl: './company-numbers.html',
  styleUrl: './company-numbers.css',
})
export class CompanyNumbersPart {
  readonly t = texts;

  heading = input.required<string>(); // for more than one company. One company has its own name
  companies = input.required<CompanyNumbers[]>();

  single = computed(() => this.companies().length === 1);
  title = computed(() => (this.single() ? this.companies()[0].companyName : this.heading()));

  // The server counts each company. The sum over all of them is made here.
  figures = computed<Figure[]>(() => {
    const t = texts().dashboard;
    return [
      { label: t.people, value: this.sum('employees') },
      { label: t.joinedThisMonth, value: this.sum('joined') },
      { label: t.leftThisMonth, value: this.sum('left') },
      { label: t.withoutManager, value: this.sum('departmentsWithoutManager'), attention: true },
    ];
  });

  withoutHireDate = computed(() => this.sum('withoutHireDate'));

  // The longest bar. One measure for all companies, so any two departments can be compared.
  private largest = computed(() =>
    Math.max(1, ...this.companies().flatMap((company) => company.departments.map((d) => d.employees))),
  );

  barWidth(employees: number): number {
    return (employees / this.largest()) * 100;
  }

  private sum(key: 'employees' | 'joined' | 'left' | 'withoutHireDate' | 'departmentsWithoutManager'): number {
    return this.companies().reduce((total, company) => total + company[key], 0);
  }
}
