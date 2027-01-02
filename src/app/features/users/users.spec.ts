import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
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
        provideRouter([{ path: 'users', component: Users }, { path: 'profile', children: [] }], withComponentInputBinding()),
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

  it('shows the state of each login, and only the buttons that make sense for it', () => {
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    const [first, second] = root().querySelectorAll('tbody tr');
    expect(first.textContent).toContain('System administrator');
    const buttons = (row: Element) => [...row.querySelectorAll('button')].map((b) => b.textContent!.trim());
    expect(buttons(first)).toEqual(['Link to employee', 'Actions', 'Change roles']); // admin is signed in, so no reset and no disable
    expect(second.textContent).toContain('Locked');
    expect(second.textContent).toContain("Hasn't changed the first password");
    expect(buttons(second)).toEqual(['Unlock now', 'Actions', 'Change roles', 'Reset password', 'Disable']);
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
    expect(root().querySelector('dialog, app-form-page')).toBeNull();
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
    expect(root().querySelector('dialog, app-form-page')).toBeNull();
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

  const tick = (id: string) => {
    field(id).click();
    harness.detectChanges();
  };

  it('sends all the roles, with Employee for a login of an employee', () => {
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    press('Change roles of nada');
    expect(field('employeeRole').disabled).toBe(true);
    expect(field('employeeRole').checked).toBe(true);
    tick('hrAdmin');
    submit();
    const request = next('PUT', API.users.roles('n1'));
    expect(request.request.body).toEqual({ roles: ['HrAdmin', 'Employee'] });
    const saved = { ...nadaLogin, roles: ['Employee', 'HrAdmin'] };
    answer(request, { success: true, message: 'Roles saved.', data: saved });
    answer(next('GET', API.users.all), page([admin, saved])); // and no GET /me/access: it is somebody else
    expect(root().querySelector('dialog, app-form-page')).toBeNull();
    expect(TestBed.inject(ToastService).toasts()[0].text).toBe('Roles saved.');
  });

  it('needs at least one role, and never sends Employee for a login without an employee', () => {
    const heba = { ...admin, id: 'h1', userName: 'heba', roles: ['HrAdmin'] };
    answer(next('GET', API.users.all), page([heba]));
    press('Change roles of heba');
    tick('hrAdmin');
    expect(text('dialog')).toContain('Choose at least one role.');
    expect(root().querySelector<HTMLButtonElement>('dialog [type=submit]')!.disabled).toBe(true);
    submit(); // nothing is sent
    tick('systemAdmin');
    submit();
    const request = next('PUT', API.users.roles('h1'));
    expect(request.request.body).toEqual({ roles: ['SystemAdmin'] });
    // Another admin has linked the login meanwhile: the form takes the new row over.
    answer(request, { success: false, message: 'This person is an employee, so the role Employee must stay.' }, 422);
    answer(next('GET', API.users.all), page([{ ...heba, employeeId: 20, roles: ['Employee', 'HrAdmin'] }]));
    expect(text('.notice-error')).toContain('must stay');
    submit();
    expect(next('PUT', API.users.roles('h1')).request.body).toEqual({ roles: ['SystemAdmin', 'Employee'] });
  });

  it('asks before admins take their own role, then leaves the page', async () => {
    const both = { ...admin, roles: ['HrAdmin', 'SystemAdmin'] };
    answer(next('GET', API.users.all), page([both]));
    const confirm = TestBed.inject(ConfirmService);

    press('Change roles of admin');
    tick('systemAdmin');
    submit();
    expect(confirm.current()!.title).toBe('Stop being a system administrator?');
    confirm.close(false);
    await Promise.resolve();
    server.expectNone(API.users.roles('a1'));

    submit();
    confirm.close(true);
    await vi.waitFor(() =>
      answer(next('PUT', API.users.roles('a1')), { success: true, message: 'Roles saved.', data: { ...admin, roles: ['HrAdmin'] } }),
    );
    answer(next('GET', API.me.access), { data: { ...access, roles: ['HrAdmin'], pages: ['people'] } });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/profile')); // and the list is not asked for again
    expect(TestBed.inject(AuthService).can('users')).toBe(false);
  });

  it('resets a password, and says what to tell the person', () => {
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    press('Reset password of nada');
    expect(text('dialog')).not.toContain('disabled');
    type('password', 'short');
    submit(); // against the rules: nothing is sent
    expect(text('dialog .field-error')).toContain('at least 8 characters');

    type('password', 'Example1234');
    submit();
    const first = next('POST', API.users.resetPassword('n1'));
    expect(first.request.body).toEqual({ password: 'Example1234' });
    answer(first, { success: false, message: 'Somebody changed this login.' }, 409);
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    expect(text('.notice-error')).toContain('Somebody changed this login.');

    submit(); // the password is still there, so the admin only sends it again
    answer(next('POST', API.users.resetPassword('n1')), { success: true, message: '', data: { ...nadaLogin, status: 'Active' } });
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    expect(root().querySelector('dialog, app-form-page')).toBeNull();
    expect(text('[role=status]').replace(/\s+/g, ' ')).toContain('The password of nada for Nada is reset.');
    expect(root().textContent).not.toContain('Example1234');
  });

  it('says that a disabled login stays disabled', () => {
    answer(next('GET', API.users.all), page([{ ...nadaLogin, status: 'Disabled' }]));
    press('Reset password of nada');
    expect(text('dialog .notice')).toContain('stays disabled');
  });

  it('asks before it disables a login, and changes only that row', async () => {
    answer(next('GET', API.users.all), page([admin, nadaLogin]));
    const confirm = TestBed.inject(ConfirmService);
    press('Disable nada');
    expect(confirm.current()!.title).toBe('Disable the login of Nada?');
    confirm.close(false);
    await Promise.resolve();
    server.expectNone(API.users.disable('n1'));

    press('Disable nada');
    confirm.close(true);
    await vi.waitFor(() =>
      answer(next('POST', API.users.disable('n1')), {
        success: true, message: 'Login disabled.', data: { ...nadaLogin, status: 'Disabled' },
      }),
    );
    expect(root().querySelectorAll('tbody tr')[1].textContent).toContain('Disabled');
    expect(TestBed.inject(ToastService).toasts()[0].text).toBe('Login disabled.');
  });

  it('enables a disabled login without a question, and shows why the server refuses it', () => {
    answer(next('GET', API.users.all), page([{ ...nadaLogin, status: 'Disabled' }]));
    press('Enable nada');
    answer(next('POST', API.users.enable('n1')), { success: false, message: 'This employee is not active any more.' }, 422);
    expect(TestBed.inject(ToastService).toasts()[0].text).toBe('This employee is not active any more.');
    press('Enable nada'); // the button works again
    answer(next('POST', API.users.enable('n1')), { success: true, message: 'Login enabled.', data: { ...nadaLogin, status: 'Active' } });
    expect(root().querySelector('tbody')!.textContent).toContain('Disable');
  });

  it('unlocks a login that 5 wrong passwords have locked', () => {
    answer(next('GET', API.users.all), page([nadaLogin]));
    press('Unlock nada now');
    answer(next('POST', API.users.enable('n1')), { success: true, message: 'Login enabled.', data: { ...nadaLogin, status: 'Active' } });
    expect(root().querySelector('tbody')!.textContent).not.toContain('Locked');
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
      expect(root().querySelector('dialog, app-form-page')).toBeNull();
    });
  });

  it('shows the login of an employee who came back, with Enable', async () => {
    answer(next('GET', API.users.all), page([admin]));
    await harness.navigateByUrl('/users?loginOf=20');
    harness.detectChanges();
    answer(next('GET', API.employees.one(20)), { data: { ...nada, hasLogin: true } });
    const list = next('GET', API.users.all);
    expect(list.request.params.toString()).toBe('search=ALX-IT-002&page=1&pageSize=20');
    answer(list, page([{ ...nadaLogin, status: 'Disabled' }]));
    expect(root().querySelector('[aria-label="Enable nada"]')).not.toBeNull();
    expect(root().querySelector<HTMLInputElement>('input[type=search]')!.value).toBe('ALX-IT-002');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/users')); // a second click works again
  });

  it('says it when another admin has made the login already', async () => {
    await openFromBell({ ...nada, hasLogin: true });
    expect(root().querySelector('dialog, app-form-page')).toBeNull();
    expect(TestBed.inject(ToastService).toasts()[0].text).toBe('Nada already has a login.');
  });
});
