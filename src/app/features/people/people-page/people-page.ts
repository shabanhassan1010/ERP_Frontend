import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

// The tabs. The title is in each list. Each tab is its own address, so a reload or a shared link opens the same list.
// The order is the order of the first setup: an employee needs a company, a department and a job title.
@Component({
  selector: 'app-people-page',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './people-page.html',
  styleUrl: './people-page.css',
})
export class PeoplePage {
  readonly tabs = [
    { path: 'companies', label: 'Companies' },
    { path: 'branches', label: 'Branches' },
    { path: 'departments', label: 'Departments' },
    { path: 'job-titles', label: 'Job titles' },
    { path: 'employees', label: 'Employees' },
  ];
}
