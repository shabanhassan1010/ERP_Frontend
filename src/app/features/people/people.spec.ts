import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { UserRole } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { Users } from '../users/users';
import { peopleRoutes } from './people.routes';

const page = (items: object[], totalCount = items.length) => ({
  success: true,
  message: '',
  data: { items, totalCount, page: 1, pageSize: 20 },
});
const company = { companyId: 2, code: 'ALX', nameEn: 'Alexandria', nameAr: 'الإسكندرية', parentCompanyId: 1, parentCompanyName: 'Head office', isActive: true };
const department = { departmentId: 7, companyId: 2, companyName: 'Alexandria', branchId: 5, branchName: 'Old port', code: 'IT', nameEn: 'IT', nameAr: null, isActive: true };
const jobTitle = { jobTitleId: 3, nameEn: 'Accountant', nameAr: null, positionLevel: 'Employee', isActive: true };

describe('people and departments', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    // jsdom draws no dialogs, so it has no showModal.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'people', children: peopleRoutes }, { path: 'users', component: Users }]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    server.verify();
    vi.useRealTimers();
  });

  const root = () => harness.routeNativeElement as HTMLElement;
  const button = (name: string) =>
    [...root().querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.trim() === name);
  const press = (name: string) => {
    button(name)!.click();
    harness.detectChanges();
  };
  const type = (id: string, value: string) => {
    const field = root().querySelector<HTMLInputElement>('#' + id)!;
    field.value = value;
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
    harness.detectChanges();
  };
  const submit = () => {
    root().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  };
  const next = (method: string, url: string): TestRequest =>
    server.expectOne((r) => r.method === method && r.url === url);
  const answer = (request: TestRequest, body: object, status = 200) => {
    request.flush(body, { status, statusText: 'x' });
    harness.detectChanges();
  };

  const open = async (url: string, role: UserRole = 'HrAdmin') => {
    TestBed.inject(AuthService).loadAccess().subscribe();
    next('GET', API.me.access).flush({
      data: { userName: 'x', displayName: 'x', roles: [role], pages: ['people', 'users'] },
    });
    harness = await RouterTestingHarness.create(url);
    harness.detectChanges();
  };

  it('opens the companies first, and leaves empty filters out of the address', async () => {
    await open('/people');
    const request = next('GET', API.companies.all);
    expect(request.request.params.toString()).toBe('page=1&pageSize=20');
    answer(request, page([company]));
    expect(root().querySelector('tbody')!.textContent).toContain('Head office');
  });

  it('gives the system admin the rows without the buttons', async () => {
    await open('/people/companies', 'SystemAdmin');
    answer(next('GET', API.companies.all), page([company]));
    expect(root().querySelector('tbody')!.textContent).toContain('ALX');
    expect(button('Add company')).toBeUndefined();
    expect(button('Edit Alexandria')).toBeUndefined();
    expect(button('Deactivate Alexandria')).toBeUndefined();
  });

  it('searches once after typing, and again for the same text after "Clear filters"', async () => {
    await open('/people/companies');
    answer(next('GET', API.companies.all), page([company]));
    vi.useFakeTimers();
    const search = (text: string) => {
      const box = root().querySelector<HTMLInputElement>('input[type=search]')!;
      box.value = text;
      box.dispatchEvent(new Event('input'));
    };

    search('a');
    search('zz');
    vi.advanceTimersByTime(400);
    const first = next('GET', API.companies.all);
    expect(first.request.params.get('search')).toBe('zz');
    answer(first, page([]));

    press('Clear filters');
    answer(next('GET', API.companies.all), page([company]));
    search('zz');
    vi.advanceTimersByTime(400);
    answer(next('GET', API.companies.all), page([]));
  });

  it('keeps the form open and shows a 409 in it, without a toast', async () => {
    await open('/people/companies');
    answer(next('GET', API.companies.all), page([]));
    press('Add company');
    answer(next('GET', API.companies.all), page([company])); // the parents

    submit(); // empty: nothing is sent
    expect(root().querySelectorAll('.field-error').length).toBe(2);

    type('code', 'alx');
    type('nameEn', 'Alex');
    submit();
    const request = next('POST', API.companies.all);
    expect(request.request.body).toEqual({ code: 'alx', nameEn: 'Alex', nameAr: null, parentCompanyId: null });
    answer(request, { success: false, message: 'Another company has the code ALX.' }, 409);

    expect(root().querySelector('.notice-error')!.textContent).toContain('Another company has the code ALX.');
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);
  });

  it('keeps an inactive parent when only the name of the company changes', async () => {
    await open('/people/companies');
    answer(next('GET', API.companies.all), page([company]));
    press('Edit Alexandria');
    answer(next('GET', API.companies.all), page([company])); // the parent, id 1, is not among the active ones
    expect(root().querySelector<HTMLSelectElement>('#parentCompanyId')!.selectedOptions[0].textContent).toBe('Head office');

    type('nameEn', 'Alex');
    submit();
    const request = next('PUT', API.companies.one(2));
    expect(request.request.body).toEqual({ code: 'ALX', nameEn: 'Alex', nameAr: 'الإسكندرية', parentCompanyId: 1 });
    answer(request, { success: true, message: 'Company saved.', data: company });
    expect(root().querySelector('dialog')).toBeNull();
    answer(next('GET', API.companies.all), page([company]));
  });

  it('sends the branch again when a department is edited, and no company', async () => {
    await open('/people/departments');
    answer(next('GET', API.departments.all), page([department]));
    answer(next('GET', API.companies.all), page([company]));
    press('Edit IT');
    const branches = next('GET', API.branches.all);
    expect(branches.request.params.toString()).toContain('companyId=2');
    expect(branches.request.params.get('isActive')).toBe('true');
    answer(branches, page([]));

    submit();
    const request = next('PUT', API.departments.one(7));
    expect(request.request.body).toEqual({ code: 'IT', nameEn: 'IT', nameAr: null, branchId: 5 });
    answer(request, { success: true, message: 'Department saved.', data: department });
    answer(next('GET', API.departments.all), page([department]));
  });

  it('clears the branch when another company is chosen', async () => {
    await open('/people/departments');
    answer(next('GET', API.departments.all), page([]));
    answer(next('GET', API.companies.all), page([company]));
    press('Add department');
    answer(next('GET', API.companies.all), page([company, { ...company, companyId: 3, nameEn: 'Giza' }]));

    type('companyId', '2');
    answer(next('GET', API.branches.all), page([{ branchId: 5, nameEn: 'Old port' }]));
    type('branchId', '5');
    type('companyId', '3');
    answer(next('GET', API.branches.all), page([]));
    expect(root().querySelector<HTMLSelectElement>('#branchId')!.value).toBe('');
  });

  it('asks before it deactivates, and changes only that row', async () => {
    await open('/people/job-titles');
    answer(next('GET', API.jobTitles.all), page([jobTitle]));
    const confirm = TestBed.inject(ConfirmService);

    press('Deactivate Accountant');
    confirm.close(false);
    await Promise.resolve(); // no request: server.verify() checks it

    press('Deactivate Accountant');
    confirm.close(true);
    await vi.waitFor(() =>
      answer(next('POST', API.jobTitles.deactivate(3)), {
        success: true,
        message: 'Job title deactivated.',
        data: { ...jobTitle, isActive: false },
      }),
    );
    expect(root().querySelector('tbody')!.textContent).toContain('Inactive');
    expect(button('Activate Accountant')).toBeDefined();
  });

  it('creates the HR login without an email, and forgets the password after it', async () => {
    await open('/users', 'SystemAdmin');
    type('userName', 'heba');
    type('password', 'Example1234');
    submit();
    const request = next('POST', API.users.hrAdmin);
    expect(request.request.body).toEqual({ userName: 'heba', email: null, password: 'Example1234' });
    answer(request, { success: true, message: '', data: { id: '1', userName: 'heba', email: null, roles: ['HrAdmin'] } }, 201);

    expect(root().querySelector('[role=status]')!.textContent).toContain('heba');
    expect(root().querySelector<HTMLInputElement>('#password')!.value).toBe('');
  });
});
