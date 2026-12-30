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
const managerTitle = { ...jobTitle, jobTitleId: 5, nameEn: 'IT manager', positionLevel: 'Manager' };
const ownerTitle = { ...jobTitle, jobTitleId: 1, nameEn: 'Company owner', positionLevel: 'Owner' };
const employee = {
  employeeId: 20, employeeCode: 'ALX-IT-002', nameEn: 'Nada', nameAr: 'ندى', email: 'nada@company.com', hireDate: '2026-12-01',
  companyId: 2, companyName: 'Alexandria', departmentId: 7, departmentName: 'IT', jobTitleId: 3, jobTitleName: 'Accountant',
  positionLevel: 'Employee', managerEmployeeId: 11, managerName: 'Omar', hasLogin: false, isActive: true, leftOn: null, oldCodes: [] as string[],
};
const omar = { employeeId: 11, employeeCode: 'ALX-IT-001', nameEn: 'Omar', positionLevel: 'Supervisor' };
const sara = { ...omar, employeeId: 12, employeeCode: 'ALX-IT-003', nameEn: 'Sara' };
const yasser = { ...omar, employeeId: 13, employeeCode: 'ALX-IT-004', nameEn: 'Yasser', positionLevel: 'Manager' };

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
        provideRouter([{ path: 'people', children: peopleRoutes }]),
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
      data: { userName: 'x', displayName: 'x', roles: [role], pages: ['people'] },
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
    answer(next('GET', API.jobTitles.all), page([jobTitle, supervisorTitle, managerTitle, ownerTitle]));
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

  it('shows who the manager is when the department already has one, and keeps the form', async () => {
    await openNewEmployee();
    type('jobTitleId', '5');
    answer(next('GET', API.employees.possibleManagers), managers({ ...omar, positionLevel: 'Owner' }));
    submit();
    const message = 'The department still has a manager: Yasser. The place must be free first.';
    answer(next('POST', API.employees.all), { success: false, message }, 422);
    expect(root().querySelector('dialog .notice-error')!.textContent).toContain(message);
    expect(root().querySelector<HTMLInputElement>('#nameEn')!.value).toBe('Nada');
  });

  // The dialog "Change position" of Nada, with the job titles loaded.
  const openChangePosition = async () => {
    await open('/people/employees');
    answer(next('GET', API.employees.all), page([employee, { ...employee, employeeId: 1, nameEn: 'Boss', positionLevel: 'Owner' }, { ...employee, employeeId: 2, nameEn: 'Gone', isActive: false }]));
    answer(next('GET', API.companies.all), page([company]));
    press('Change position of Nada');
    answer(next('GET', API.jobTitles.all), page([jobTitle, supervisorTitle, managerTitle, ownerTitle]));
  };
  const plan = (more: object = {}) => ({
    data: { newPositionLevel: 'Supervisor', possibleManagers: [yasser], reports: [], waitingEmployees: [], ...more },
  });
  const report = (employeeId: number, nameEn: string, ...possibleManagers: object[]) => ({
    employeeId, nameEn, employeeCode: `ALX-IT-0${employeeId}`, possibleManagers,
  });
  const chosen = (id: string) => root().querySelector<HTMLSelectElement>('#' + id)!.value;

  it('offers only job titles in another position, and not for an owner or somebody who left', async () => {
    await openChangePosition();
    expect(button('Change position of Boss')).toBeUndefined();
    expect(button('Change position of Gone')).toBeUndefined();
    expect([...root().querySelectorAll<HTMLOptionElement>('#newJobTitleId option')].map((o) => o.value)).toEqual(['', '4', '5']);
    expect(button('Change position')!.disabled).toBe(true);
  });

  it('shows what will happen, saves it, and then says who moved', async () => {
    await openChangePosition();
    type('newJobTitleId', '4');
    const preview = next('GET', API.employees.positionChange(20));
    expect(preview.request.params.toString()).toBe('jobTitleId=4');
    const karim = { employeeId: 30, employeeCode: 'ALX-IT-009', nameEn: 'Karim' };
    answer(preview, plan({ waitingEmployees: [karim] }));
    expect(root().querySelector('dialog')!.textContent).toContain('Yasser');
    expect(root().querySelector('dialog .notice')!.textContent).toContain('Karim');

    submit();
    const save = next('PUT', API.employees.position(20));
    expect(save.request.body).toEqual({ jobTitleId: 4, managerEmployeeId: 13, reports: [] });
    answer(save, { data: { employee: { ...employee, jobTitleName: 'IT supervisor', managerName: 'Yasser' }, movedEmployees: [karim] } });
    answer(next('GET', API.employees.all), page([employee]));
    expect(root().querySelector('dialog')).toBeNull();
    const status = root().querySelector('[role=status]')!.textContent;
    expect(status).toContain('IT supervisor');
    expect(status).toContain('Karim');
  });

  it('makes HR choose for each person, or one for everybody', async () => {
    await openChangePosition();
    type('newJobTitleId', '5');
    answer(next('GET', API.employees.positionChange(20)), plan({
      possibleManagers: [yasser, omar],
      reports: [report(31, 'Ali', omar, sara), report(32, 'Mona', sara, omar), report(33, 'Hany', yasser)],
    }));
    submit(); // nobody chosen: nothing is sent
    expect(root().querySelectorAll('.field-error').length).toBe(3);
    expect(document.activeElement!.id).toBe('managerId'); // the first empty list

    type('managerId', '13');
    type('shared', '12');
    expect([chosen('report-31'), chosen('report-32')]).toEqual(['12', '12']);
    type('report-31', '11');
    expect(chosen('shared')).toBe('');
    submit();
    const save = next('PUT', API.employees.position(20));
    expect(save.request.body).toEqual({
      jobTitleId: 5,
      managerEmployeeId: 13,
      reports: [
        { employeeId: 31, managerEmployeeId: 11 },
        { employeeId: 32, managerEmployeeId: 12 },
        { employeeId: 33, managerEmployeeId: 13 },
      ],
    });

    // Somebody was faster: the message stays, the lists are new, and a choice that still fits stays.
    answer(save, { message: 'The people under this employee have changed. Open the form again.' }, 409);
    answer(next('GET', API.employees.positionChange(20)), plan({
      possibleManagers: [yasser, omar],
      reports: [report(31, 'Ali', omar, sara), report(34, 'Laila', omar, sara)],
    }));
    expect(root().querySelector('dialog .notice-error')!.textContent).toContain('have changed');
    expect([chosen('managerId'), chosen('report-31'), chosen('report-34')]).toEqual(['13', '11', '']);
    answer(next('GET', API.employees.all), page([employee])); // the list was old too
  });

  it('says why a job title is refused, and forgets it with another one', async () => {
    await openChangePosition();
    type('newJobTitleId', '5');
    answer(next('GET', API.employees.positionChange(20)), { message: 'The department still has a manager: Yasser.' }, 422);
    expect(root().querySelector('dialog .field-error')!.textContent).toContain('Yasser');
    expect(button('Change position')!.disabled).toBe(true);
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);

    type('newJobTitleId', '4');
    expect(root().querySelector('dialog .field-error')).toBeNull();
    answer(next('GET', API.employees.positionChange(20)), plan());
    expect(button('Change position')!.disabled).toBe(false);
  });

  const openEmployees = async (...items: object[]) => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 30, 0, 30) }); // half past midnight: still the 29th in London
    await open('/people/employees');
    const request = next('GET', API.employees.all);
    expect(request.request.params.get('isActive')).toBe('true'); // who works here now
    answer(request, page(items));
    answer(next('GET', API.companies.all), page([company]));
  };
  const dialog = () => root().querySelector('dialog');
  const status = () => root().querySelector('[role=status]')!.textContent;
  const karim = { employeeId: 30, employeeCode: 'ALX-IT-009', nameEn: 'Karim' };
  const gone = { ...employee, hasLogin: true, isActive: false, leftOn: '2026-12-20' };

  it('records that somebody left, with a manager for everybody under them', async () => {
    await openEmployees({ ...employee, hasLogin: true });
    press('Deactivate Nada');
    expect(button('Deactivate')!.disabled).toBe(true); // not before HR sees who is affected
    answer(next('GET', API.employees.leaving(20)), { data: { reports: [report(31, 'Ali', omar, sara), report(33, 'Hany', yasser)] } });
    expect(root().querySelector<HTMLInputElement>('#leftOn')!.value).toBe('2026-12-30');
    expect(dialog()!.textContent).toContain("can't sign in from now on");

    submit(); // nobody chosen for Ali: nothing is sent
    expect(document.activeElement!.id).toBe('report-31');
    type('report-31', '12');
    for (const [date, reason] of [['2026-12-31', 'future'], ['2026-11-30', 'before the hire date'], ['', 'Enter the last working day']]) {
      type('leftOn', date);
      root().querySelector('#leftOn')!.dispatchEvent(new Event('change'));
      harness.detectChanges();
      submit(); // nothing is sent
      expect(root().querySelector('#leftOn-error')!.textContent).toContain(reason);
    }
    type('leftOn', '2026-12-20');
    root().querySelector('#leftOn')!.dispatchEvent(new Event('change'));
    submit();
    const save = next('POST', API.employees.deactivate(20));
    expect(save.request.body).toEqual({
      leftOn: '2026-12-20',
      reports: [{ employeeId: 31, managerEmployeeId: 12 }, { employeeId: 33, managerEmployeeId: 13 }],
    });
    answer(save, { data: { employee: gone, movedEmployees: [karim] } });
    answer(next('GET', API.employees.all), page([]));
    expect(dialog()).toBeNull();
    expect(status()).toContain('20 Dec 2026');
    expect(status()).toContain('The login is disabled.');
    expect(status()).toContain('Karim');
  });

  it('asks again who is under them after a 409, and keeps the message', async () => {
    await openEmployees(employee);
    press('Deactivate Nada');
    answer(next('GET', API.employees.leaving(20)), { data: { reports: [] } });
    expect(dialog()!.textContent).not.toContain('sign in'); // no login
    submit();
    answer(next('POST', API.employees.deactivate(20)), { message: 'The people under this employee have changed.' }, 409);
    answer(next('GET', API.employees.leaving(20)), { data: { reports: [report(31, 'Ali', omar, sara)] } });
    expect(dialog()!.querySelector('.notice-error')!.textContent).toContain('have changed');
    expect(chosen('report-31')).toBe('');
    answer(next('GET', API.employees.all), page([employee]));
  });

  it('shows why somebody can not leave, and tries again only after a failure', async () => {
    await openEmployees(employee);
    press('Deactivate Nada');
    answer(next('GET', API.employees.leaving(20)), { message: 'The database is not available.' }, 500);
    press('Try again');
    expect(dialog()!.querySelector('.notice-error')).toBeNull();
    answer(next('GET', API.employees.leaving(20)), { message: 'This employee is not active already.' }, 422);
    answer(next('GET', API.employees.all), page([])); // the list was old
    expect(dialog()!.querySelector('.notice-error')!.textContent).toContain('not active already');
    expect(button('Try again')).toBeUndefined();
    expect(button('Deactivate')!.disabled).toBe(true);
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);
  });

  it('records that somebody came back, and says that the login is still disabled', async () => {
    await openEmployees(gone);
    expect(root().querySelector('tbody')!.textContent).toContain('Left 20 Dec 2026');
    expect(button('Deactivate Nada')).toBeUndefined();
    press('Activate Nada');
    const returning = { leftOn: '2026-12-20', positionLevel: 'Employee', possibleManagers: [omar, sara], waitingEmployees: [karim] };
    answer(next('GET', API.employees.returning(20)), { data: returning });
    expect(dialog()!.querySelector('.notice')!.textContent).toContain('Karim');

    submit(); // nobody chosen: nothing is sent
    expect(document.activeElement!.id).toBe('managerId');
    type('managerId', '12');
    type('returnedOn', '2026-12-19');
    root().querySelector('#returnedOn')!.dispatchEvent(new Event('change'));
    harness.detectChanges();
    submit(); // before the last working day: nothing is sent
    expect(root().querySelector('#returnedOn-error')!.textContent).toContain('before the last working day');
    type('returnedOn', '2026-12-20'); // the same day is fine
    root().querySelector('#returnedOn')!.dispatchEvent(new Event('change'));
    submit();
    const save = next('POST', API.employees.activate(20));
    expect(save.request.body).toEqual({ returnedOn: '2026-12-20', managerEmployeeId: 12 });
    answer(save, { data: { employee: { ...employee, hasLogin: true, managerName: 'Sara' }, movedEmployees: [karim] } });
    answer(next('GET', API.employees.all), page([employee]));
    expect(dialog()).toBeNull();
    expect(status()).toContain('reports to Sara');
    expect(status()).toContain('stays disabled until the system admin enables it');
    expect(status()).toContain('These people now report to Nada');
  });

  it('says who has the place when a manager can not come back', async () => {
    await openEmployees(gone);
    press('Activate Nada');
    const message = 'The department still has a manager: Sara. The place must be free first.';
    answer(next('GET', API.employees.returning(20)), { message }, 422);
    answer(next('GET', API.employees.all), page([gone]));
    expect(dialog()!.querySelector('.notice-error')!.textContent).toContain(message);
    expect(button('Activate')!.disabled).toBe(true);
  });

  const sales = { ...department, departmentId: 8, code: 'SAL', nameEn: 'Sales' };
  const cairo = { ...company, companyId: 3, code: 'CAI', nameEn: 'Cairo', nameAr: null };
  // The dialog "Transfer" of Nada, with the dropdowns loaded.
  const openTransfer = async (row: object = employee) => {
    await openEmployees(row, { ...employee, employeeId: 1, nameEn: 'Boss', positionLevel: 'Owner' }, { ...gone, employeeId: 2, nameEn: 'Gone' });
    press('Transfer Nada');
    answer(next('GET', API.companies.all), page([company, cairo]));
    answer(next('GET', API.jobTitles.all), page([jobTitle, supervisorTitle, ownerTitle]));
    const departments = next('GET', API.departments.all);
    expect(departments.request.params.get('companyId')).toBe('2');
    answer(departments, page([department, sales]));
  };
  const options = (id: string) => [...root().querySelectorAll<HTMLOptionElement>(`#${id} option`)].map((o) => o.value);

  it('offers a transfer to other departments, and not for an owner or somebody who left', async () => {
    await openTransfer();
    expect(button('Transfer Boss')).toBeUndefined();
    expect(button('Transfer Gone')).toBeUndefined();
    expect(options('toDepartmentId')).toEqual(['', '8']); // not the one of today
    expect(options('toJobTitleId')).toEqual(['', '3', '4']); // no owner
    expect([chosen('toCompanyId'), chosen('toJobTitleId')]).toEqual(['2', '3']); // as today
    expect(button('Transfer')!.disabled).toBe(true);
  });

  it('moves somebody, with a manager for who stays behind, and shows the new code', async () => {
    await openTransfer();
    type('toDepartmentId', '8');
    const preview = next('GET', API.employees.transfer(20));
    expect(preview.request.params.toString()).toBe('departmentId=8&jobTitleId=3');
    answer(preview, plan({ reports: [report(31, 'Ali', omar, sara)], waitingEmployees: [karim] }));
    expect(dialog()!.textContent).toContain('They stay in IT.');
    expect(dialog()!.querySelector('.notice')!.textContent).toContain('Karim');
    submit(); // nobody chosen for Ali
    expect(document.activeElement!.id).toBe('report-31');

    type('report-31', '12');
    submit();
    const save = next('POST', API.employees.transfer(20));
    expect(save.request.body).toEqual({
      departmentId: 8, jobTitleId: 3, transferredOn: '2026-12-30', managerEmployeeId: 13,
      reports: [{ employeeId: 31, managerEmployeeId: 12 }],
    });
    const moved = { ...employee, employeeCode: 'ALX-SAL-001', oldCodes: ['ALX-IT-002'], departmentName: 'Sales', managerName: 'Yasser' };
    answer(save, { data: { employee: moved, movedEmployees: [karim] } });
    answer(next('GET', API.employees.all), page([moved]));
    expect(dialog()).toBeNull();
    for (const text of ['ALX-SAL-001', 'Sales', 'Yasser', 'ALX-IT-002', 'Karim']) expect(status()).toContain(text);
    expect(root().querySelector('tbody .code')!.textContent).toContain('Was ALX-IT-002');
  });

  it('forgets the department with another company, and checks the day', async () => {
    await openTransfer();
    type('toDepartmentId', '8');
    answer(next('GET', API.employees.transfer(20)), plan());
    type('toCompanyId', '3');
    expect(button('Transfer')!.disabled).toBe(true);
    answer(next('GET', API.departments.all), page([{ ...sales, departmentId: 9, companyId: 3 }]));
    expect(chosen('toDepartmentId')).toBe('');

    type('toDepartmentId', '9');
    answer(next('GET', API.employees.transfer(20)), plan());
    const day = root().querySelector<HTMLInputElement>('#transferredOn')!;
    for (const [value, reason] of [['', 'Enter the day'], ['2026-12-31', 'future'], ['2026-11-30', 'hire date']]) {
      day.value = value;
      day.dispatchEvent(new Event('change'));
      submit(); // nothing is sent
      expect(root().querySelector('#transferredOn-error')!.textContent).toContain(reason);
    }
  });

  it('says who has the place, and shows where the person is now when somebody was faster', async () => {
    await openTransfer();
    type('toDepartmentId', '8');
    answer(next('GET', API.employees.transfer(20)), { message: 'The department still has a manager: Yasser.' }, 422);
    expect(root().querySelector('#plan-error')!.textContent).toContain('Yasser');
    type('toJobTitleId', '4');
    expect(root().querySelector('#plan-error')).toBeNull();
    answer(next('GET', API.employees.transfer(20)), plan());
    submit();
    const message = 'This employee has just moved to another department. Open the form again.';
    answer(next('POST', API.employees.transfer(20)), { message }, 409);
    answer(next('GET', API.employees.transfer(20)), plan());
    answer(next('GET', API.employees.all), page([{ ...employee, departmentId: 9, departmentName: 'Stores', employeeCode: 'ALX-STO-001' }]));
    expect(dialog()!.querySelector('.notice-error')!.textContent).toContain(message);
    expect(dialog()!.textContent).toContain('ALX-STO-001');
    expect(options('toDepartmentId')).toEqual(['', '7', '8']);
  });

  it('has no Deactivate for the owner and on their own row', async () => {
    TestBed.inject(AuthService).login({ userNameOrEmail: 'x', password: 'x' }).subscribe();
    const accessToken = `h.${btoa(JSON.stringify({ sub: '1', role: 'HrAdmin', employeeId: '20' }))}.s`;
    next('POST', API.auth.login).flush({ data: { accessToken, accessTokenExpiresAt: '2030-01-01T00:00:00Z', mustChangePassword: false } });
    await openEmployees(employee, { ...employee, employeeId: 1, nameEn: 'Boss', positionLevel: 'Owner' }, { ...employee, employeeId: 2, nameEn: 'Mona' });
    expect(button('Deactivate Nada')).toBeUndefined();
    expect(button('Deactivate Boss')).toBeUndefined();
    expect(button('Deactivate Mona')).toBeDefined();
  });

  const boss = { ...omar, employeeId: 1, employeeCode: 'ALX-EX-001', nameEn: 'Boss', positionLevel: 'Owner' };
  const ownerPlan = (more: object = {}) => ({
    data: {
      oldOwner: boss, newOwner: { ...omar, employeeId: 20, nameEn: 'Nada' }, jobTitleName: 'Company owner', departmentName: 'Management',
      getsNewCode: true, reports: [], movedEmployees: [], ...more,
    },
  });
  // The dialog "Change owner" of Alexandria, with Nada chosen. The plan is not answered yet.
  const chooseNada = async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 30, 0, 30) });
    await open('/people/companies');
    answer(next('GET', API.companies.all), page([company, { ...company, companyId: 3, nameEn: 'Closed', isActive: false }]));
    press('Change owner of Alexandria');
    const { params } = server.match((r) => r.url === API.employees.all).map((people) => {
      answer(people, page([{ ...employee, ...boss }, { ...employee, hasLogin: true }]));
      return people.request;
    })[0];
    expect([params.get('companyId'), params.get('isActive'), params.get('hasLogin')]).toEqual(['2', 'true', null]);
    root().querySelector<HTMLInputElement>('input[type=radio]')!.click();
    harness.detectChanges();
  };
  // Press "Change owner" in the dialog, and answer the question after it.
  const sendOwner = async (sure: boolean) => {
    submit();
    TestBed.inject(ConfirmService).close(sure);
    await new Promise((done) => setTimeout(done));
    harness.detectChanges();
  };

  it('offers another owner for an active company, without the owner of today', async () => {
    await chooseNada();
    expect(button('Change owner of Closed')).toBeUndefined();
    expect(root().querySelectorAll('input[type=radio]').length).toBe(1);
    expect(button('Change owner')!.disabled).toBe(true); // not before the plan is there
    const preview = next('GET', API.companies.ownerChange(2));
    expect(preview.request.params.toString()).toBe('employeeId=20');
    answer(preview, { message: 'This company has no owner yet. Add the owner as a new employee.' }, 422);
    expect(root().querySelector('#plan-error')!.textContent).toContain('no owner yet');
    expect(button('Change owner')!.disabled).toBe(true);
  });

  it('shows what another owner changes, asks once more, and says what happened', async () => {
    await chooseNada();
    answer(next('GET', API.companies.ownerChange(2)), ownerPlan({ reports: [report(31, 'Ali', omar, sara)], movedEmployees: [karim] }));
    for (const text of ['Company owner in Management', 'employee code changes', 'Karim', 'Boss leaves the company']) {
      expect(dialog()!.textContent).toContain(text);
    }
    const confirm = TestBed.inject(ConfirmService);
    submit(); // nobody chosen for Ali
    expect(document.activeElement!.id).toBe('report-31');
    expect(confirm.current()).toBeNull();

    type('report-31', '12');
    submit();
    expect(confirm.current()!.message).toContain("Boss can't be activated again");
    await sendOwner(false); // no request: server.verify() checks it
    expect(dialog()).not.toBeNull();

    await sendOwner(true);
    const save = next('PUT', API.companies.owner(2));
    expect(save.request.body).toEqual({
      employeeId: 20, changedOn: '2026-12-30', reports: [{ employeeId: 31, managerEmployeeId: 12 }],
    });
    answer(save, {
      data: {
        newOwner: { ...employee, employeeCode: 'ALX-EX-002', positionLevel: 'Owner' },
        oldOwner: { ...employee, ...boss, hasLogin: true, isActive: false, leftOn: '2026-12-30' },
        movedEmployees: [karim],
      },
    });
    expect(dialog()).toBeNull();
    for (const text of ['Nada is now the owner of Alexandria', 'ALX-EX-002', 'Boss', '30 Dec 2026', 'login is disabled', 'Karim']) {
      expect(status()).toContain(text);
    }
  });

  it('checks the day of another owner, and asks again after a refused save', async () => {
    await chooseNada();
    answer(next('GET', API.companies.ownerChange(2)), ownerPlan());
    const setDay = (value: string) => {
      const day = root().querySelector<HTMLInputElement>('#changedOn')!;
      day.value = value;
      day.dispatchEvent(new Event('change'));
      harness.detectChanges();
    };
    for (const [value, reason] of [['', 'Enter the day'], ['2026-12-31', 'future'], ['2026-11-30', 'hire date']]) {
      setDay(value);
      submit(); // no question, and nothing is sent
      expect(root().querySelector('#changedOn-error')!.textContent).toContain(reason);
      expect(TestBed.inject(ConfirmService).current()).toBeNull();
    }

    setDay('2026-12-29');
    await sendOwner(true);
    const message = 'The people under this employee have changed. Open the form again.';
    answer(next('PUT', API.companies.owner(2)), { message }, 409);
    answer(next('GET', API.companies.ownerChange(2)), ownerPlan({ movedEmployees: [karim] }));
    expect(dialog()!.querySelector('.notice-error')!.textContent).toContain(message);
    expect(dialog()!.textContent).toContain('Karim');
    expect(root().querySelector<HTMLInputElement>('#changedOn')!.value).toBe('2026-12-29');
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
    expect(button('Change position of Nada')).toBeUndefined();
    expect(button('Deactivate Nada')).toBeUndefined();
  });
});
