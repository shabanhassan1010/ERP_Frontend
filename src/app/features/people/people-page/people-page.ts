import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

// The title and the tabs. Each tab is its own address, so a reload or a shared link opens the same list.
// The employees get a tab here when their endpoints are finished.
@Component({
  selector: 'app-people-page',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './people-page.html',
  styleUrl: './people-page.css',
})
export class PeoplePage {
  canEdit = inject(AuthService).canEditOrganisation;

  readonly tabs = [
    { path: 'companies', label: 'Companies' },
    { path: 'branches', label: 'Branches' },
    { path: 'departments', label: 'Departments' },
    { path: 'job-titles', label: 'Job titles' },
  ];
}
