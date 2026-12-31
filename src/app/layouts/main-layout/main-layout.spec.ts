import { Component, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { setLanguage } from '../../core/i18n/language';
import { AuthService } from '../../core/services/auth.service';
import { MainLayout } from './main-layout';

@Component({ template: '' })
class Page {}

describe('The menu', () => {
  const pages = signal<string[]>([]);
  let harness: RouterTestingHarness;

  const menu = () => harness.routeNativeElement!.querySelector('.menu')!;
  const people = () => menu().querySelector('button')!;
  const lists = () => [...menu().querySelectorAll('.lists a')].map((link) => link.textContent!.trim());

  async function open(address: string) {
    harness = await RouterTestingHarness.create(address);
    harness.detectChanges();
  }

  function click() {
    people().click();
    harness.detectChanges();
  }

  beforeEach(() => {
    setLanguage('en');
    pages.set(['dashboard', 'people']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { can: (page: string) => pages().includes(page), displayName: signal('Mona'), accessToken: 'x', logout: () => {} },
        },
        provideRouter([
          {
            path: '',
            component: MainLayout,
            children: [
              { path: 'dashboard', component: Page },
              { path: 'people', children: [{ path: '', redirectTo: 'companies', pathMatch: 'full' }, { path: '**', component: Page }] },
            ],
          },
        ]),
      ],
    });
  });

  it('opens the lists under People on a list, and marks that list', async () => {
    await open('/people');

    expect(lists()).toEqual(['Companies', 'Branches', 'Departments', 'Job titles', 'Employees']);
    expect(people().getAttribute('aria-expanded')).toBe('true');
    expect(menu().querySelector('[aria-current=page]')!.textContent).toContain('Companies');
  });

  it('keeps the lists closed on another page until People is clicked', async () => {
    await open('/dashboard');
    expect(lists()).toEqual([]);

    click();
    expect(lists().length).toBe(5);

    click();
    expect(lists()).toEqual([]);
  });

  it('marks People when its lists are closed on one of them', async () => {
    await open('/people/employees');
    expect(people().classList).not.toContain('active');

    click();
    expect(people().classList).toContain('active');
  });

  it('closes the lists when another page opens', async () => {
    await open('/people/branches');
    await harness.navigateByUrl('/dashboard');
    harness.detectChanges();

    expect(lists()).toEqual([]);
  });

  it('has no People for somebody without that page', async () => {
    pages.set(['dashboard']);
    await open('/dashboard');

    expect(menu().querySelector('button')).toBeNull();
  });
});
