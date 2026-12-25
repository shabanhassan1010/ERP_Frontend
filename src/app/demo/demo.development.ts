import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { demoApiInterceptor } from './demo-api.interceptor';
import { DEMO_PASSWORD, DEMO_USERS } from './demo-data';


// Same shape as in demo.ts (this file replaces it, so it can't import from it).
export interface DemoAccount {
  userName: string;
  password: string;
  name: string;
  description: string;
}

export const demoAccounts: DemoAccount[] = DEMO_USERS.map((user) => ({
  userName: user.userName,
  password: DEMO_PASSWORD,
  name: user.name,
  description: user.description,
}));

// environment.useDemoApi turns the sample data on and off.
export const demoInterceptors: HttpInterceptorFn[] = environment.useDemoApi ? [demoApiInterceptor] : [];
