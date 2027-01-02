import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { texts } from '../../../core/i18n/language';
import { CompanyNumbers } from '../../../core/models/dashboard.model';
import { Bar, BarChart } from '../charts/bar-chart';
import { ChangeChart, ChangeRow } from '../charts/change-chart';
import { Figure, Figures } from '../figures/figures';
import { Folder } from '../folder/folder';

// Companies with their departments. HR and an owner see the same part, about other companies.
@Component({
  selector: 'app-company-numbers',
  imports: [BarChart, ChangeChart, Figures, Folder, RouterLink],
  templateUrl: './company-numbers.html',
  styleUrl: './company-numbers.css',
})
export class CompanyNumbersPart {
  readonly t = texts;

  heading = input.required<string>(); // for more than one company. One company has its own name
  companies = input.required<CompanyNumbers[]>();

  title = computed(() => (this.companies().length === 1 ? this.companies()[0].companyName : this.heading()));

  // The choice above the numbers. Everything in this folder follows it. null = all of them.
  chosenId = signal<number | null>(null);
  shown = computed(() => {
    const chosen = this.companies().filter((company) => company.companyId === this.chosenId());
    return chosen.length ? chosen : this.companies();
  });
  single = computed(() => this.shown().length === 1);

  // The server counts each company. The sum over all of them is made here.
  people = computed(() => this.sum('employees'));
  withoutHireDate = computed(() => this.sum('withoutHireDate'));
  figures = computed<Figure[]>(() => {
    const t = texts().dashboard;
    return [
      { icon: 'people', label: t.people, value: this.people() },
      { icon: 'joined', label: t.joinedThisMonth, value: this.sum('joined') },
      { icon: 'left', label: t.leftThisMonth, value: this.sum('left') },
      { icon: 'missing', label: t.withoutManager, value: this.sum('departmentsWithoutManager'), attention: true },
    ];
  });

  companyBars = computed<Bar[]>(() =>
    this.shown().map(({ companyId, companyName, employees }) => ({ id: companyId, label: companyName, value: employees })),
  );

  departmentBars = computed<Bar[]>(() =>
    this.shown().flatMap((company) =>
      company.departments.map((department) => ({
        id: department.departmentId,
        label: department.departmentName,
        value: department.employees,
        note: this.single() ? undefined : company.companyName, // two companies can both have an "IT"
        link: ['/dashboard/departments', department.departmentId],
      })),
    ),
  );

  // One company: its departments. More than one: the companies.
  changeRows = computed<ChangeRow[]>(() =>
    this.single()
      ? this.shown()[0].departments.map(({ departmentId, departmentName, joined, left }) => ({
          id: departmentId, label: departmentName, joined, left, link: ['/dashboard/departments', departmentId],
        }))
      : this.shown().map(({ companyId, companyName, joined, left }) => ({ id: companyId, label: companyName, joined, left })),
  );

  choose(id: number | string): void {
    this.chosenId.set(Number(id) || null);
  }

  private sum(key: 'employees' | 'joined' | 'left' | 'withoutHireDate' | 'departmentsWithoutManager'): number {
    return this.shown().reduce((total, company) => total + company[key], 0);
  }
}
