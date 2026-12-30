import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { TeamMember } from '../../core/models/dashboard.model';
import { ToastService } from '../../core/services/toast.service';
import { dashboardRoutes } from './dashboard.routes';
import { percentText } from './charts/percent';
import { peopleTree } from './people-part/people-tree';

const nobody = { logins: null, companies: null, myCompanies: null, myDepartment: null, myTeam: null };
const dashboard = (parts: object) => ({ data: { from: '2026-12-01', to: '2026-12-30', ...nobody, ...parts } });
const department = (departmentId: number, more: object = {}) => ({
  departmentId, departmentName: `Department ${departmentId}`, managerName: 'Yasser', supervisors: 1,
  employees: 4, joined: 0, left: 0, withoutHireDate: 0, ...more,
});
const company = (companyId: number, more: object = {}) => ({
  companyId, companyName: `Company ${companyId}`, employees: 4, joined: 1, left: 2, withoutHireDate: 0,
  departmentsWithoutManager: 0, departments: [department(companyId * 10)], ...more,
});
const person = (employeeId: number, managerEmployeeId: number | null, more: Partial<TeamMember> = {}): TeamMember => ({
  employeeId, employeeCode: `E-${employeeId}`, nameEn: `Person ${employeeId}`, jobTitleName: 'Developer',
  positionLevel: 'Employee', managerEmployeeId, managerName: managerEmployeeId ? `Person ${managerEmployeeId}` : null, ...more,
});
const change = (employeeId: number, date: string) => ({ employeeId, employeeCode: `E-${employeeId}`, nameEn: `Person ${employeeId}`, date });

describe('the dashboard', () => {
  let server: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', children: dashboardRoutes }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => server.verify());

  const root = () => harness.routeNativeElement!;
  const text = (selector: string) =>
    [...root().querySelectorAll(selector)].map((element) => element.textContent!.replace(/\s+/g, ' ').trim());
  const open = async (url: string, api: string, body: object, status = 200) => {
    await harness.navigateByUrl(url);
    server.expectOne(api).flush(body, { status, statusText: 'x' });
    harness.detectChanges();
  };
  const show = (parts: object) => open('/dashboard', API.dashboard.mine, dashboard(parts));

  it('shows a system admin only the logins', async () => {
    await show({ logins: { active: 5, locked: 1, disabled: 2, firstPasswordNotChanged: 3, employeesWithoutLogin: 0 } });
    expect(text('h2')).toEqual(['Logins']);
    expect(text('dd')).toEqual(['8', '1', '0']);
    expect(text('.parts li')).toEqual(['Active563%', 'Locked113%', 'Disabled225%', 'Chose their own password563%', 'First password not changed338%']);
    expect(text('.attention')).toEqual(['1']); // the 0 needs nobody
  });

  it('adds up the companies, keeps their order, and marks a department without a manager', async () => {
    await show({
      myCompanies: [
        company(2),
        company(1, { withoutHireDate: 1, departmentsWithoutManager: 1, departments: [department(10, { managerName: null })] }),
      ],
    });
    expect(text('h2')).toEqual(['Your companies']);
    expect(text('dd')).toEqual(['8', '2', '4', '1']);
    expect(text('.company th')).toEqual(['Company 2', 'Company 1']);
    expect(text('td .attention')).toEqual(['No manager']);
    expect(root().textContent).toContain('1 person has none');
    expect(root().querySelector('td a')!.getAttribute('href')).toBe('/dashboard/departments/20');
  });

  it('uses the name of the company when there is only one', async () => {
    await show({ myCompanies: [company(3)] });
    expect(text('h2')).toEqual(['Company 3']);
    expect(text('.company')).toEqual([]);
  });

  it('draws the longest bar first, and a click on a company chooses it for the whole folder', async () => {
    await show({
      companies: [
        company(1, { departments: [department(10, { employees: 3 }), department(11, { employees: 9, left: 1 })] }),
        company(2, { employees: 7, joined: 0, left: 0 }),
      ],
    });
    const charts = () => text('h3');
    expect(charts()).toEqual(['People in each company', 'Joined and left this month', 'The largest departments', 'All departments']);
    expect(text('app-bar-chart .value')).toEqual(['7', '4', '9', '4', '3']);
    expect(text('app-change-chart li .label')).toEqual(['Company 1']); // nothing happened in the other one

    [...root().querySelectorAll<HTMLButtonElement>('button.bar-row')].find((b) => b.textContent!.includes('Company 1'))!.click();
    harness.detectChanges();
    expect(root().querySelector('select')!.value).toBe('1');
    expect(text('dd')[0]).toBe('4');
    expect(charts()).toEqual(['People in each department', 'Joined and left this month', 'All departments']);
    expect(text('app-bar-chart .label')).toEqual(['Department 11', 'Department 10']);
    expect(text('app-change-chart li .label')).toEqual(['Department 11']);

    const select = root().querySelector('select')!;
    select.value = '';
    select.dispatchEvent(new Event('change'));
    harness.detectChanges();
    expect(text('dd')[0]).toBe('11');
  });

  it('says how many bars are only in the table', async () => {
    await show({ companies: [company(1, { departments: Array.from({ length: 10 }, (_, i) => department(i + 1)) })] });
    expect(text('app-bar-chart .bar-row').length).toBe(8);
    expect(text('app-bar-chart .rest')).toEqual(['2 more in the table below']);
    expect(text('app-change-chart p')).toEqual(['Nobody joined or left this month.']);
  });

  it('draws a chart of people only when there is something to compare', async () => {
    const people = [person(1, 9), person(2, 1), person(3, 1), person(4, 2, { jobTitleName: 'Tester' })];
    await show({ myTeam: { people, joined: [], left: [] } });
    expect(text('app-bar-chart h3')).toEqual(['People by job title', 'People who report to each manager']);
    expect(text('app-bar-chart .value')).toEqual(['3', '1', '2', '1']);
  });

  it('draws no chart when every job title has one person', async () => {
    await show({ myTeam: { people: [person(1, 9), person(2, 9, { jobTitleName: 'Tester' })], joined: [], left: [] } });
    expect(text('app-bar-chart')).toEqual([]);
  });

  it('shows both parts to somebody with two roles, their own team first', async () => {
    await show({ companies: [company(1), company(2)], myTeam: { people: [person(5, 1)], joined: [], left: [] } });
    expect(text('h2')).toEqual(['Your team', 'All companies']);
  });

  it('shows the names of who joined and left, also twice for the same person', async () => {
    await show({
      myDepartment: {
        departmentId: 4, departmentName: 'IT', companyName: 'Head office', people: [person(1, 9)],
        joined: [change(1, '2026-12-20'), change(1, '2026-12-01')], left: [change(1, '2026-12-10')],
      },
    });
    expect(text('dd')).toEqual(['1', '2', '1']);
    expect(text('.changes li')).toEqual(['Person 1E-120 Dec', 'Person 1E-11 Dec', 'Person 1E-110 Dec']);
    expect(root().textContent).toContain('Reports to Person 9');
  });

  it('shows who moved between departments, and nothing about it when nobody did', async () => {
    await show({
      companies: [company(1, { departments: [department(1, { movedIn: 2, movedOut: 1 }), department(2, { movedIn: 0, movedOut: 0 })] })],
      myDepartment: {
        departmentId: 4, departmentName: 'IT', companyName: 'Head office', people: [person(1, 9)],
        joined: [], left: [], movedIn: [change(3, '2026-12-20')], movedOut: [],
      },
    });
    expect(text('.changes h3')).toEqual(['Joined this month', 'Left this month', 'Moved in from another department']);
    expect(text('td .second').filter((line) => line.includes('moved'))).toEqual(['2 moved in', '1 moved out']);
  });

  it('says that there is nothing when the server sends no part', async () => {
    await show({});
    expect(text('h2')).toEqual(['Nothing to show here']);
  });

  it('shows the message of the server and tries again', async () => {
    await open('/dashboard', API.dashboard.mine, { message: 'The numbers are not ready.' }, 500);
    expect(text('[role=alert] p')).toEqual(['The numbers are not ready.']);
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);
    root().querySelector('button')!.click();
    server.expectOne(API.dashboard.mine).flush(dashboard({ myTeam: { people: [], joined: [], left: [] } }));
    harness.detectChanges();
    expect(text('h2')).toEqual(['Your team']);
  });

  it('opens the people of a department', async () => {
    await open('/dashboard/departments/7', API.dashboard.department(7), {
      data: { departmentId: 7, departmentName: 'Sales', companyName: 'Ships', people: [person(1, null)], joined: [], left: [] },
    });
    expect(text('h1')).toEqual(['Sales']);
    expect(text('.main')).toEqual(['Person 1']);
  });

  it('says why a department does not open', async () => {
    await open('/dashboard/departments/8', API.dashboard.department(8), { message: 'The department was not found.' }, 404);
    expect(text('[role=alert] p')).toEqual(['The department was not found.']);
  });
});

describe('who is under whom', () => {
  const tree = (people: TeamMember[]) => peopleTree(people).map((row) => [row.employeeId, row.depth]);

  it('puts everybody under their manager, supervisors first', () => {
    const people = [
      person(4, 3), person(2, 1), person(3, 1, { positionLevel: 'Supervisor' }), person(1, 99, { positionLevel: 'Manager' }),
    ];
    expect(tree(people)).toEqual([[1, 0], [3, 1], [4, 2], [2, 1]]);
  });

  it('loses nobody when two people are above each other', () => {
    expect(tree([person(1, 2), person(2, 1)]).map(([id]) => id).sort()).toEqual([1, 2]);
  });
});

describe('the share of a part', () => {
  it.each([[0, 10, '0%'], [1, 500, '<1%'], [499, 500, '99%'], [5, 5, '100%'], [0, 0, '0%']])('%i of %i is %s', (value, total, text) => {
    expect(percentText(value, total)).toBe(text);
  });
});
