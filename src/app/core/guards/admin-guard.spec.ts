import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { adminGuard } from './admin-guard';

// Opens an admin page and returns the URL the user really lands on.
async function openAdminPageAs(user: object | null): Promise<string> {
  localStorage.clear();
  if (user) localStorage.setItem('erp.user', JSON.stringify(user));

  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideRouter([
        { path: 'admin-page', canMatch: [adminGuard], children: [] },
        { path: '**', children: [] },
      ]),
    ],
  });

  const router = TestBed.inject(Router);
  await router.navigateByUrl('/admin-page');
  return router.url;
}

describe('adminGuard', () => {
  it('lets an admin in', async () => {
    expect(await openAdminPageAs({ roles: ['SystemAdmin'] })).toBe('/admin-page');
  });

  it('sends a normal user to the forbidden page', async () => {
    expect(await openAdminPageAs({ roles: ['Employee'] })).toBe('/forbidden');
  });

  it('sends a signed-out visitor to login and remembers the page', async () => {
    expect(await openAdminPageAs(null)).toBe('/auth/login?returnUrl=%2Fadmin-page');
  });
});
