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
const supervisorTitle = { ...jobTitle, jobTitleId: 4, nameEn: 'IT supervisor', positionLevel: 'Supervisor' };
const ownerTitle = { ...jobTitle, jobTitleId: 1, nameEn: 'Company owner', positionLevel: 'Owner' };
const employee = {
  employeeId: 20, employeeCode: 'ALX-IT-002', nameEn: 'Nada', nameAr: 'ندى', email: 'nada@company.com', hireDate: '2026-12-01',
  companyId: 2, companyName: 'Alexandria', departmentId: 7, departmentName: 'IT', jobTitleId: 3, jobTitleName: 'Accountant',
  positionLevel: 'Employee', managerEmployeeId: 11, managerName: 'Omar', hasLogin: false, isActive: true,
};
const omar = { employeeId: 11, employeeCode: 'ALX-IT-001', nameEn: 'Omar', positionLevel: 'Supervisor' };
const sara = { ...omar, employeeId: 12, employeeCode: 'ALX-IT-003', nameEn: 'Sara' };

describe('people and departments', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    // jsdom draws no dialogs, so it has no showModal.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    Element.prototype.scrollIntoView = () => {}; // jsdom has none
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

  // The dialog of a new employee, with the company chosen and its departments loaded.
  const openNewEmployee = async () => {
    await open('/people/employees');
    answer(next('GET', API.employees.all), page([]));
    answer(next('GET', API.companies.all), page([company]));
    press('Add employee');
    answer(next('GET', API.jobTitles.all), page([jobTitle, supervisorTitle, ownerTitle]));
    answer(next('GET', API.companies.all), page([company, { ...company, companyId: 3, nameEn: 'Giza' }]));
    type('nameEn', 'Nada');
    type('companyId', '2');
    const departments = next('GET', API.departments.all);
    expect(departments.request.params.get('companyId')).toBe('2');
    expect(departments.request.params.get('isActive')).toBe('true');
    answer(departments, page([department]));
    type('departmentId', '7');
  };
  const reportsTo = () => root().querySelector<HTMLSelectElement>('#managerEmployeeId');
  const managers = (...data: object[]) => ({ success: true, message: '', data });

  it('chooses the only possible manager, and shows the new code and who moved', async () => {
    await openNewEmployee();
    type('jobTitleId', '4');
    const request = next('GET', API.employees.possibleManagers);
    expect(request.request.params.toString()).toBe('departmentId=7&jobTitleId=4');
    submit(); // the managers are not known yet: nothing is sent
    answer(request, managers(omar));
    expect(reportsTo()!.value).toBe('11');

    submit();
    const create = next('POST', API.employees.all);
    expect(create.request.body).toEqual({
      departmentId: 7, jobTitleId: 4, nameEn: 'Nada', nameAr: null, email: null, hireDate: null, managerEmployeeId: 11,
    });
    answer(create, {
      success: true,
      message: 'Employee added.',
      data: { employee, movedEmployees: [{ employeeId: 30, employeeCode: 'ALX-IT-009', nameEn: 'Karim' }] },
    }, 201);
    answer(next('GET', API.employees.all), page([employee]));

    expect(root().querySelector('dialog')).toBeNull();
    const added = root().querySelector('[role=status]')!;
    expect(added.textContent).toContain('ALX-IT-002');
    expect(added.textContent).toContain('Karim');
    press('Close');
    expect(added.textContent).not.toContain('Karim');
  });

  it('makes HR choose between two managers, and asks again after another job title', async () => {
    await openNewEmployee();
    type('jobTitleId', '3');
    answer(next('GET', API.employees.possibleManagers), managers(omar, sara));
    expect(reportsTo()!.value).toBe('');
    submit(); // nobody chosen: nothing is sent
    expect(root().querySelector('.field-error')!.textContent).toContain('Choose who this person reports to.');

    type('managerEmployeeId', '12');
    type('jobTitleId', '4');
    expect(reportsTo()!.value).toBe('');
    answer(next('GET', API.employees.possibleManagers), managers(omar));
    expect(reportsTo()!.value).toBe('11');
  });

  it('hides "Reports to" for an owner, and keeps a 409 in the form', async () => {
    await openNewEmployee();
    type('jobTitleId', '1');
    answer(next('GET', API.employees.possibleManagers), managers());
    expect(reportsTo()).toBeNull();

    submit();
    const create = next('POST', API.employees.all);
    expect(create.request.body.managerEmployeeId).toBeNull();
    answer(create, { success: false, message: 'This company already has an owner.' }, 409);
    expect(root().querySelector('.notice-error')!.textContent).toContain('This company already has an owner.');
  });

  it('says when the company has no owner yet, and forgets it with another company', async () => {
    await openNewEmployee();
    type('jobTitleId', '3');
    answer(next('GET', API.employees.possibleManagers), { success: false, message: 'Record the owner of this company first.' }, 422);
    expect(root().querySelector('form')!.textContent).toContain('Record the owner of this company first.');
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);

    type('companyId', '3');
    answer(next('GET', API.departments.all), page([{ ...department, departmentId: 8, companyId: 3 }]));
    expect(root().querySelector('form')!.textContent).not.toContain('Record the owner');
    type('departmentId', '8');
    answer(next('GET', API.employees.possibleManagers), managers(sara));
    expect(reportsTo()!.value).toBe('12');
  });

  it('sends every field again when an employee is edited, and keeps a manager who left the list', async () => {
    await open('/people/employees');
    answer(next('GET', API.employees.all), page([employee]));
    answer(next('GET', API.companies.all), page([company]));
    press('Edit Nada');
    answer(next('GET', API.jobTitles.all), page([jobTitle, supervisorTitle, ownerTitle]));
    answer(next('GET', API.employees.possibleManagers), managers(sara)); // Omar is not in it any more
    expect(reportsTo()!.selectedOptions[0].textContent!.trim()).toBe('Omar');
    // Only titles of the same position.
    expect([...root().querySelectorAll<HTMLOptionElement>('#jobTitleId option')].map((o) => o.value)).toEqual(['', '3']);

    type('email', '');
    submit();
    const request = next('PUT', API.employees.one(20));
    expect(request.request.body).toEqual({
      jobTitleId: 3, nameEn: 'Nada', nameAr: 'ندى', email: null, hireDate: '2026-12-01', managerEmployeeId: 11,
    });
    answer(request, { success: true, message: 'Employee saved.', data: employee });
    answer(next('GET', API.employees.all), page([employee]));
  });

  it('says when only the choices of a filter could not be loaded, and loads them again', async () => {
    await open('/people/employees');
    answer(next('GET', API.employees.all), page([employee]));
    answer(next('GET', API.companies.all), { message: 'The companies are not available.' }, 500);
    expect(root().querySelector('.notice-error')!.textContent).toContain('The companies are not available.');
    expect(root().querySelector('tbody')!.textContent).toContain('Nada'); // the list stays

    press('Try again');
    answer(next('GET', API.companies.all), page([company]));
    expect(root().querySelector('.notice-error')).toBeNull();
    expect(root().querySelector('select[aria-label=Company]')!.textContent).toContain('Alexandria');
  });

  it('gives the system admin the employees without the buttons', async () => {
    await open('/people/employees', 'SystemAdmin');
    answer(next('GET', API.employees.all), page([employee]));
    answer(next('GET', API.companies.all), page([company]));
    expect(root().querySelector('tbody')!.textContent).toContain('1 Dec 2026');
    expect(button('Add employee')).toBeUndefined();
    expect(button('Edit Nada')).toBeUndefined();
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
