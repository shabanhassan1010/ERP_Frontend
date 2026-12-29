import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Users } from './users';

const page = (items: object[], totalCount = items.length) => ({
  success: true,
  message: '',
  data: { items, totalCount, page: 1, pageSize: 20 },
});
const nada = {
  employeeId: 20, employeeCode: 'ALX-IT-002', nameEn: 'Nada', email: 'nada@company.com',
  departmentName: 'IT', companyName: 'Alexandria', hasLogin: false, isActive: true,
};
const omar = { ...nada, employeeId: 11, employeeCode: 'ALX-IT-001', nameEn: 'Omar', email: null };
const admin = {
  id: 'a1', userName: 'admin', email: null, roles: ['SystemAdmin'], status: 'Active', mustChangePassword: false,
  employeeId: null, employeeCode: null, employeeName: null,
};
const nadaLogin = {
  ...admin, id: 'n1', userName: 'nada', email: 'nada@company.com', roles: ['Employee'], status: 'Locked', mustChangePassword: true,
  employeeId: 20, employeeCode: 'ALX-IT-002', employeeName: 'Nada',
};
const access = { userName: 'admin', displayName: 'admin', roles: ['SystemAdmin'], pages: ['users'] };

describe('users and logins', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    // jsdom draws no dialogs, so it has no showModal.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    Element.prototype.scrollIntoView = () => {}; // jsdom has none
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'users', component: Users }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).loadAccess().subscribe();
    next('GET', API.me.access).flush({ data: access });
    harness = await RouterTestingHarness.create('/users');
    harness.detectChanges();
  });

  afterEach(() => {
    server.verify();
    vi.useRealTimers();
  });

  const root = () => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => root().querySelector(selector)?.textContent ?? '';
  const field = (id: string) => root().querySelector<HTMLInputElement>('#' + id)!;
  const press = (name: string) => {
    [...root().querySelectorAll('button')]
      .find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.trim() === name)!
      .click();
    harness.detectChanges();
  };
  const type = (id: string, value: string) => {
    field(id).value = value;
    field(id).dispatchEvent(new Event('input'));
    harness.detectChanges();
  };
  const choose = (employeeId: number) => {
    root().querySelector<HTMLInputElement>(`input[type=radio][value="${employeeId}"]`)!.click();
    harness.detectChanges();
  };
  const submit = () => {
    root().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    harness.detectChanges();
  };
  const next = (method: string, url: string): TestRequest =>
    server.expectOne((r) => r.method === method && r.url === url);
  const answer = (request: TestRequest, body: object, status = 200) => {
    request.flush(body, { status, statusText: 'x' });
    harness.detectChanges();
  };

  it('shows the state of each login, and the link button only without an employee', () => {
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    const [first, second] = root().querySelectorAll('tbody tr');
    expect(first.textContent).toContain('System administrator');
    expect(first.querySelector('button')!.textContent).toContain('Link to employee');
    expect(second.textContent).toContain('Locked');
    expect(second.textContent).toContain("Hasn't changed the first password");
    expect(second.querySelector('button')).toBeNull();
  });

  it('asks only for active people without a login, fills the email, and says what to tell the person', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Create login');
    const people = next('GET', API.employees.all);
    expect(people.request.params.toString()).toBe('isActive=true&page=1&pageSize=20&hasLogin=false');
    answer(people, page([nada, omar], 45));
    expect(text('fieldset')).toContain('first 2 of 45');

    submit(); // nothing is chosen or typed: nothing is sent
    expect(text('fieldset')).toContain('Choose the employee.');

    choose(20);
    expect(field('email').value).toBe('nada@company.com');
    type('userName', 'nada');
    type('password', 'Example1234');
    submit();
    const request = next('POST', API.users.all);
    expect(request.request.body).toEqual({ employeeId: 20, userName: 'nada', email: 'nada@company.com', password: 'Example1234' });
    answer(request, { success: true, message: '', data: nadaLogin }, 201);
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    expect(root().querySelector('dialog')).toBeNull();
    expect(text('[role=status]')).toContain('The login nada for Nada is ready.');
  });

  it('changes the email with the employee, but never one that the admin typed', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Create login');
    answer(next('GET', API.employees.all), page([nada, omar]));
    choose(20);
    choose(11);
    expect(field('email').value).toBe(''); // Omar has none, and Nada's must not stay
    type('email', 'other@company.com');
    choose(20);
    expect(field('email').value).toBe('other@company.com');
  });

  it('shows a 422 in the dialog, and drops an employee who has a login by now', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Create login');
    answer(next('GET', API.employees.all), page([nada, omar]));
    choose(20);
    type('userName', 'nada');
    type('password', 'Example1234');
    submit();
    answer(next('POST', API.users.all), { success: false, message: 'This employee already has a login.' }, 422);
    answer(next('GET', API.employees.all), page([omar]));

    expect(text('.notice-error')).toContain('This employee already has a login.');
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);
    expect(text('fieldset')).not.toContain('Chosen');
    expect(field('userName').value).toBe('nada');
    submit(); // nobody is chosen now: nothing is sent, and never as an HR login
  });

  it('keeps the chosen employee after another search', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Create login');
    answer(next('GET', API.employees.all), page([nada, omar]));
    choose(20);

    vi.useFakeTimers();
    const box = root().querySelector<HTMLInputElement>('fieldset input[type=search]')!;
    box.value = 'om';
    box.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(400);
    const request = next('GET', API.employees.all);
    expect(request.request.params.get('search')).toBe('om');
    answer(request, page([omar]));
    expect(text('fieldset')).toContain('Chosen: Nada');
  });

  it('links a login, and asks for the pages again when it is the own login of the admin', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Link admin to an employee');
    answer(next('GET', API.employees.all), page([omar]));
    choose(11);
    submit();
    const request = next('PUT', API.users.employee('a1'));
    expect(request.request.body).toEqual({ employeeId: 11 });
    const linked = { ...admin, roles: ['Employee', 'SystemAdmin'], employeeId: 11, employeeCode: 'ALX-IT-001', employeeName: 'Omar' };
    answer(request, { success: true, message: 'Login linked to the employee.', data: linked });

    answer(next('GET', API.users.all), page([linked]));
    answer(next('GET', API.me.access), { data: { ...access, displayName: 'Omar' } });
    expect(TestBed.inject(AuthService).displayName()).toBe('Omar');
    expect(root().querySelector('dialog')).toBeNull();
  });

  it('does not ask for the pages again when it links the login of somebody else', () => {
    answer(next('GET', API.users.all), page([{ ...admin, id: 'h1', userName: 'heba', roles: ['HrAdmin'] }]));
    press('Link heba to an employee');
    answer(next('GET', API.employees.all), page([nada]));
    choose(20);
    submit();
    answer(next('PUT', API.users.employee('h1')), { success: true, message: 'x', data: { ...nadaLogin, id: 'h1', userName: 'heba' } });
    answer(next('GET', API.users.all), page([]));
  });

  it('reloads both lists when the login itself was linked by another admin', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Link admin to an employee');
    answer(next('GET', API.employees.all), page([omar]));
    choose(11);
    submit();
    answer(next('PUT', API.users.employee('a1')), { success: false, message: 'This login already belongs to an employee.' }, 422);
    answer(next('GET', API.employees.all), page([omar]));
    answer(next('GET', API.users.all), page([{ ...admin, employeeId: 5, employeeName: 'Sara' }]));
    expect(text('.notice-error')).toContain('already belongs');
  });

  it('creates the HR login without an email and without an employee', () => {
    answer(next('GET', API.users.all), page([admin]));
    press('Create HR login');
    type('userName', 'heba');
    type('password', 'Example1234');
    submit();
    const request = next('POST', API.users.hrAdmin);
    expect(request.request.body).toEqual({ userName: 'heba', email: null, password: 'Example1234' });
    answer(request, { success: true, message: '', data: { ...admin, id: '1', userName: 'heba', roles: ['HrAdmin'] } }, 201);
    answer(next('GET', API.users.all), page([admin]));
    expect(text('[role=status]')).toContain('The login heba');
  });

  // What the bell opens for "New employee needs a login", while this page is open.
  const openFromBell = async (employee: object) => {
    answer(next('GET', API.users.all), page([admin]));
    await harness.navigateByUrl('/users?newLoginFor=20');
    harness.detectChanges();
    answer(next('GET', API.employees.one(20)), { data: employee });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/users')); // a reload does not open it again
    harness.detectChanges();
  };

  it('opens the form for the employee of a notification', async () => {
    await openFromBell({ ...nada, hasLogin: false });
    answer(next('GET', API.employees.all), page([omar])); // Nada is not among the first ones, and stays chosen
    expect(text('fieldset')).toContain('Chosen: Nada');
    expect(field('email').value).toBe('nada@company.com');
    press('Cancel'); // nothing was typed, so no question
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(root().querySelector('dialog')).toBeNull();
    });
  });

  it('says it when another admin has made the login already', async () => {
    await openFromBell({ ...nada, hasLogin: true });
    expect(root().querySelector('dialog')).toBeNull();
    expect(TestBed.inject(ToastService).toasts()[0].text).toBe('Nada already has a login.');
  });
});
