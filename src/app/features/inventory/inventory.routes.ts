import { Routes } from '@angular/router';
import { adminGuard } from '../../core/guards/admin-guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

// Every path here starts with /inventory (set in app.routes.ts).
export const inventoryRoutes: Routes = [
  { path: '', redirectTo: 'products', pathMatch: 'full' },
  {
    path: 'products',
    loadComponent: () =>
      import('./products/product-list/product-list').then((m) => m.ProductList),
  },
  {
    path: 'products/new',
    canMatch: [adminGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./products/product-form/product-form').then((m) => m.ProductForm),
  },
  {
    path: 'products/:id/edit',
    canMatch: [adminGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./products/product-edit/product-edit').then((m) => m.ProductEdit),
  },
];
