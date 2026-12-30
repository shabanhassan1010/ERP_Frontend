import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { texts } from '../../../core/i18n/language';

// The tabs. The title is in each list. Each tab is its own address, so a reload or a shared link opens the same list.
// The order is the order of the first setup: an employee needs a company, a department and a job title.
@Component({
  selector: 'app-people-page',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './people-page.html',
  styleUrl: './people-page.css',
})
export class PeoplePage {
  readonly t = texts;
  readonly tabs = [
    { path: 'companies', title: 'companies' },
    { path: 'branches', title: 'branches' },
    { path: 'departments', title: 'departments' },
    { path: 'job-titles', title: 'jobTitles' },
    { path: 'employees', title: 'employees' },
  ] as const;
}
