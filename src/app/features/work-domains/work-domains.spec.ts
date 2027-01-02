import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { workDomainsRoutes } from './work-domains.routes';

const ahmed = { employeeId: 1, employeeCode: 'ALX-IT-001', nameEn: 'Ahmed', jobTitleName: 'Supervisor' };
const mohamed = { employeeId: 2, employeeCode: 'ALX-IT-002', nameEn: 'Mohamed', jobTitleName: 'Developer' };
const names = { nameEn: 'IT', nameAr: null };
const switches = {
  ticketsEnabled: true, tasksEnabled: false, projectsEnabled: false,
  evaluationEnabled: false, allowSelfClaim: false, requireReassignReason: false,
};
const domain = (more: object = {}) => ({
  workDomainId: 5, code: 'IT', ...names, ...switches, departmentId: 3, departmentName: 'IT', companyId: 1, companyName: 'Alexandria',
  isActive: false, staff: [], canEdit: true, canEditStaff: true,
  checklist: [
    { key: 'PEOPLE', text: 'x', isDone: true },
    { key: 'SETUP_ADMIN', text: 'x', isDone: false },
    { key: 'STATUSES', text: 'x', isDone: false },
    { key: 'NEW_POINT', text: 'A new point of the server', isDone: false },
  ],
  ...more,
});
const setupAdmin = { ...ahmed, workDomainStaffId: 11, role: 'Admin' };
const triage = { ...mohamed, workDomainStaffId: 12, role: 'Triage' };
const department = (departmentId: number, code: string) => ({
  departmentId, code, nameEn: code, nameAr: null, companyId: 1, companyName: 'Alexandria', branchId: null, branchName: null, isActive: true,
});
const ok = (data: unknown, message = '') => ({ success: true, message, data });
const no = (message: string) => ({ success: false, message });

describe('work domains', () => {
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
        provideRouter([{ path: 'work-domains', children: workDomainsRoutes }]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  const next = (method: string, url: string): TestRequest => server.expectOne((r) => r.method === method && r.url === url);
  const answer = (request: TestRequest, body: object, status = 200) => {
    request.flush(body, { status, statusText: 'x' });
    harness?.detectChanges();
  };
  const open = async (address: string, roles = ['SystemAdmin']) => {
    TestBed.inject(AuthService).loadAccess().subscribe();
    answer(next('GET', API.me.access), { data: { userName: 'x', displayName: 'x', roles, pages: ['work-domains'] } });
    harness = await RouterTestingHarness.create(address);
    harness.detectChanges();
  };
  const openOne = async (more: object = {}) => {
    await open('/work-domains/5');
    answer(next('GET', API.workDomains.one(5)), ok(domain(more)));
  };
  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent!.replace(/\s+/g, ' ');
  const field = <T extends HTMLElement = HTMLInputElement>(selector: string) => root().querySelector<T>(selector)!;
  const buttons = () => [...root().querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') ?? b.textContent)!.trim());
  const press = (name: string) => {
    [...root().querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.trim() === name)!.click();
    harness.detectChanges();
  };
  const submit = () => {
    field('form').dispatchEvent(new Event('submit', { cancelable: true }));
    harness.detectChanges();
  };
  const type = (selector: string, value: string) => {
    field(selector).value = value;
    field(selector).dispatchEvent(new Event('input'));
    harness.detectChanges();
  };
  const choose = (selector: string, value: string) => {
    field(selector).value = value;
    field(selector).dispatchEvent(new Event('change'));
    harness.detectChanges();
  };
  const click = (selector: string) => {
    field(selector).click();
    harness.detectChanges();
  };
  const options = (selector: string) => [...field<HTMLSelectElement>(selector).options].map((o) => o.value).filter(Boolean);

  it('the system admin adds a department, and goes on to what is missing', async () => {
    await open('/work-domains');
    answer(next('GET', API.workDomains.all), ok([]));
    press('Add department');
    answer(next('GET', API.departments.all), ok({ items: [department(3, 'IT'), department(4, 'HR-CAIRO'), department(6, 'FIN')], totalCount: 3, page: 1, pageSize: 100 }));
    answer(next('GET', API.workDomains.all), ok([domain({ departmentId: 6 })]));
    expect(options('#departmentId')).toEqual(['3', '4']); // FIN is added already

    choose('#departmentId', '4');
    expect(text()).toContain('Use 2 to 10 English letters or numbers.'); // HR-CAIRO does not fit in a ticket number
    choose('#departmentId', '3');
    expect([field('#code').value, field('#nameEn').value]).toEqual(['IT', 'IT']);
    expect(text()).not.toContain('Use 2 to 10');

    click('#ticketsEnabled');
    expect(text()).toContain('Turn on at least one');
    submit(); // nothing is sent
    click('#ticketsEnabled');
    submit();
    const taken = 'The code IT is used by another department. Choose another one: it is the start of every ticket number.';
    answer(next('POST', API.workDomains.all), no(taken), 409);
    answer(next('GET', API.departments.all), ok({ items: [department(3, 'IT')], totalCount: 1, page: 1, pageSize: 100 }));
    answer(next('GET', API.workDomains.all), ok([]));
    expect(text()).toContain(taken);

    type('#code', 'ALXIT');
    submit();
    const create = next('POST', API.workDomains.all);
    expect(create.request.body).toEqual({ departmentId: 3, code: 'ALXIT', ...names, ...switches });
    answer(create, ok(domain({ code: 'ALXIT' })), 201);
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/work-domains/5');
    answer(next('GET', API.workDomains.one(5)), ok(domain()));
  });

  it('empties the choice when another admin has just added the same department', async () => {
    await open('/work-domains');
    answer(next('GET', API.workDomains.all), ok([]));
    press('Add department');
    const page = ok({ items: [department(3, 'IT')], totalCount: 1, page: 1, pageSize: 100 });
    answer(next('GET', API.departments.all), page);
    answer(next('GET', API.workDomains.all), ok([]));
    choose('#departmentId', '3');
    submit();
    answer(next('POST', API.workDomains.all), no('This department is in the list already.'), 409);
    answer(next('GET', API.departments.all), page);
    answer(next('GET', API.workDomains.all), ok([domain()]));
    expect(text()).toContain('Every active department is added already.');
    submit(); // nothing is sent
  });

  it('the manager sees their department and can not add one', async () => {
    await open('/work-domains', ['Employee']);
    answer(next('GET', API.workDomains.all), ok([domain({ projectsEnabled: true })]));
    expect(buttons()).toEqual([]);
    expect(text()).toContain('Tickets, Projects');
    expect(text()).toContain('Closed');
    expect(field('tbody a').getAttribute('href')).toBe('/work-domains/5');
  });

  it('shows what is done, what is missing and what comes later', async () => {
    await openOne();
    const points = [...root().querySelectorAll('.missing li')].map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
    expect(points[0]).toMatch(/supervisor Done\.$/);
    expect(points.slice(1)).toEqual(['A setup admin', 'Statuses, and the moves between them (comes later)', 'A new point of the server']);
  });

  it('a setup admin only reads', async () => {
    await openOne({ canEdit: false, canEditStaff: false, staff: [triage, setupAdmin] });
    expect(buttons()).toEqual([]);
    expect(text()).toMatch(/Ahmed.*Setup admin.*Mohamed.*Triage/); // the setup admin first
  });

  it('changes the switches, and never sends the code or the department', async () => {
    await openOne();
    press('Edit settings');
    expect(field('#code')).toBeNull();
    click('#allowSelfClaim');
    submit();
    const save = next('PUT', API.workDomains.one(5));
    expect(save.request.body).toEqual({ ...names, ...switches, allowSelfClaim: true });
    answer(save, ok(domain({ allowSelfClaim: true }), 'Settings saved.'));
    expect(field('dialog, app-form-page')).toBeNull();
  });

  it('gives a role, and offers nobody the same role twice', async () => {
    await openOne({ staff: [setupAdmin] });
    press('Give a role');
    answer(next('GET', API.workDomains.possibleStaff(5)), ok([ahmed, mohamed]));
    submit(); // nothing is sent
    expect(text()).toContain('Choose the role.');
    expect(text()).toContain('Choose the person.');

    click('#Triage');
    choose('#employeeId', '1');
    click('#Admin'); // Ahmed is that already
    expect(options('#employeeId')).toEqual(['2']);
    expect(field('#employeeId').value).toBe('');

    choose('#employeeId', '2');
    submit();
    const give = next('POST', API.workDomains.staff(5));
    expect(give.request.body).toEqual({ employeeId: 2, role: 'Admin' });
    // Mohamed has moved a moment ago: the list and the page load again.
    answer(give, no('Choose an active employee of the same department.'), 422);
    answer(next('GET', API.workDomains.possibleStaff(5)), ok([ahmed]));
    answer(next('GET', API.workDomains.one(5)), ok(domain({ staff: [setupAdmin] })));
    expect(text()).toContain('Choose an active employee of the same department.');

    click('#Viewer');
    choose('#employeeId', '1');
    submit();
    answer(next('POST', API.workDomains.staff(5)), ok(domain({ staff: [setupAdmin, { ...ahmed, workDomainStaffId: 13, role: 'Viewer' }] }), 'Role given.'));
    expect(field('dialog, app-form-page')).toBeNull();
    expect(root().querySelectorAll('tbody tr').length).toBe(2);
  });

  it('suggests the setup admin while there is none', async () => {
    await openOne();
    press('Give a role');
    answer(next('GET', API.workDomains.possibleStaff(5)), ok([ahmed]));
    expect(field('#Admin').checked).toBe(true);
  });

  it('ends a role after a question, and loads again when somebody was faster', async () => {
    await openOne({ staff: [setupAdmin, triage] });
    const end = async () => {
      press('End the role of Mohamed: Triage');
      TestBed.inject(ConfirmService).close(true);
      await harness.fixture.whenStable();
      return next('POST', API.workDomains.endStaff(5, 12));
    };
    answer(await end(), {}, 500);
    answer(await end(), no('This person does not have this role any more. Open the department again.'), 409);
    answer(next('GET', API.workDomains.one(5)), ok(domain({ staff: [setupAdmin] })));
    expect(text()).not.toContain('Mohamed');
  });

  it('keeps the last setup admin of an open department', async () => {
    await openOne({ isActive: true, staff: [setupAdmin] });
    expect(buttons()).not.toContain('End the role of Ahmed: Setup admin');
    expect(text()).toContain('Name another one first.');
    expect(text()).not.toContain('This department is closed');
  });

  it('loads again when the bell opens the same department, and says when it is not theirs', async () => {
    await openOne({ staff: [setupAdmin] });
    await TestBed.inject(Router).navigate(['/work-domains', 5], { onSameUrlNavigation: 'reload' });
    answer(next('GET', API.workDomains.one(5)), no('This department does not exist here.'), 404);
    expect(text()).toContain('This department does not exist here.');
  });
});
