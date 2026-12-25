import { HttpInterceptorFn } from '@angular/common/http';

export interface DemoAccount {
  userName: string;
  password: string;
  name: string;
  description: string;
}

// Used by the production build: no demo users and no demo answers.
// In development angular.json swaps this file with demo.development.ts.
export const demoAccounts: DemoAccount[] = [];
export const demoInterceptors: HttpInterceptorFn[] = [];
