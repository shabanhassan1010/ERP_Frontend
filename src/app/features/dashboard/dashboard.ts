import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

// Start page: one card per module. When the backend has a dashboard endpoint,
// add a DashboardService and show its numbers here.
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private auth = inject(AuthService);

  displayName = this.auth.displayName;

  modules = [
    { path: '/inventory/products', title: 'Inventory', text: 'Product list, prices and status' },
  ];
}
