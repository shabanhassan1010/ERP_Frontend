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

  it('marks People on each of its lists, also when they are closed', async () => {
    await open('/people/employees');
    expect(people().classList).toContain('active');

    click();
    expect(people().classList).toContain('active');
  });

  it('says in the bar at the top where the person is', async () => {
    const place = () => [...harness.routeNativeElement!.querySelectorAll('.place span')].map((name) => name.textContent);
    await open('/people/employees');
    expect(place()).toEqual(['People', 'Employees']);

    await harness.navigateByUrl('/dashboard');
    harness.detectChanges();
    expect(place()).toEqual(['Dashboard']);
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

  describe('closed to icons', () => {
    const arrow = () => harness.routeNativeElement!.querySelector<HTMLElement>('.arrow')!;
    const press = (element: HTMLElement) => {
      element.click();
      harness.detectChanges();
    };

    afterEach(() => localStorage.removeItem('menu'));

    it('stays closed the next time, and opens again', async () => {
      await open('/dashboard');
      expect(arrow().getAttribute('aria-label')).toBe('Close the menu');

      press(arrow());
      expect(arrow().getAttribute('aria-label')).toBe('Open the menu');
      expect(localStorage.getItem('menu')).toBe('closed');

      press(arrow());
      expect(localStorage.getItem('menu')).toBe('open');
    });

    it('marks People on a list, and shows the lists beside it only after a click', async () => {
      localStorage.setItem('menu', 'closed');
      await open('/people/employees');
      expect(lists()).toEqual([]);
      expect(people().classList).toContain('active');

      click();
      expect(lists().length).toBe(5);

      press(arrow().ownerDocument.body);
      expect(lists()).toEqual([]);
    });

    it('closes the lists when one of them is chosen, also the one that is open', async () => {
      localStorage.setItem('menu', 'closed');
      await open('/people/employees');
      click();
      press([...menu().querySelectorAll<HTMLElement>('.lists a')].at(-1)!); // Employees

      expect(lists()).toEqual([]);
    });

    it('closes the lists on Escape and goes back to People', async () => {
      localStorage.setItem('menu', 'closed');
      await open('/dashboard');
      click();
      menu().querySelector('.lists a')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      harness.detectChanges();

      expect(lists()).toEqual([]);
      expect(document.activeElement).toBe(people());
    });
  });

  describe('on a small screen', () => {
    const button = () => harness.routeNativeElement!.querySelector<HTMLElement>('.menu-button')!;
    const press = () => {
      button().click();
      harness.detectChanges();
    };

    beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })));
    afterEach(() => vi.unstubAllGlobals());

    it('lies over the page until another page opens', async () => {
      await open('/people/branches');
      expect(menu()).toBeNull();

      press();
      expect(button().getAttribute('aria-expanded')).toBe('true');
      expect(lists().length).toBe(5);

      await harness.navigateByUrl('/dashboard');
      harness.detectChanges();
      expect(menu()).toBeNull();
    });

    it('closes on Escape', async () => {
      await open('/dashboard');
      press();
      menu().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      harness.detectChanges();

      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(button());
    });
  });
});
