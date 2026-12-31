import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { TeamList } from './team-list/team-list';
import { TeamPage } from './team-page/team-page';

// Draws its page one step later, as the main layout does.
@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class Layout {}

const ali = { employeeId: 1, employeeCode: 'ALX-IT-001', nameEn: 'Ali', jobTitleName: 'Developer', isKeyPerson: false };
const tarek = { employeeId: 2, employeeCode: 'ALX-IT-002', nameEn: 'Tarek', jobTitleName: 'Team lead', isKeyPerson: false };
const team = (more: object = {}, members: object[] = []) => ({
  teamId: 7, nameEn: 'Tech Support', nameAr: null, description: null, companyId: 1, companyName: 'Alexandria',
  departmentId: 3, departmentName: 'IT', isActive: false, deactivatedAt: null, deactivatedByName: null, deactivationReason: null, keyPersonEmployeeId: null, keyPersonName: null, rowVersion: 'AAE=',
  memberCount: members.length, canEdit: true, members, ...more,
});
const withTarek = (more: object = {}) =>
  team({ keyPersonEmployeeId: 2, keyPersonName: 'Tarek', ...more }, [{ ...tarek, isKeyPerson: true }, ali]);
const ok = (data: unknown, message = '') => ({ success: true, message, data });
const page = (items: object[]) => ok({ items, totalCount: items.length, page: 1, pageSize: 20 });

describe('teams', () => {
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
        provideRouter([
          { path: 'teams', component: TeamList },
          { path: 'teams/:id', component: TeamPage },
          { path: 'in-layout', component: Layout, children: [{ path: ':id', component: TeamPage }] },
        ]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  const open = async (address: string, roles = ['Employee']) => {
    TestBed.inject(AuthService).loadAccess().subscribe();
    answer(next('GET', API.me.access), { data: { userName: 'x', displayName: 'x', roles, pages: ['teams'] } });
    harness = await RouterTestingHarness.create(address);
    harness.detectChanges();
  };
  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent!.replace(/\s+/g, ' ');
  const buttons = () => [...root().querySelectorAll('button')].map((b) => b.textContent!.trim());
  const button = (name: string) =>
    [...root().querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.trim() === name)!;
  const press = (name: string) => {
    button(name).click();
    harness.detectChanges();
  };
  const submit = () => {
    root().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    harness.detectChanges();
  };
  const type = (selector: string, value: string) => {
    const field = root().querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    harness.detectChanges();
  };
  const tick = (employeeId: number) => {
    root().querySelector<HTMLInputElement>(`input[type=checkbox][value="${employeeId}"]`)!.click();
    harness.detectChanges();
  };
  const next = (method: string, url: string): TestRequest => server.expectOne((r) => r.method === method && r.url === url);
  const answer = (request: TestRequest, body: object, status = 200) => {
    request.flush(body, { status, statusText: 'x' });
    harness?.detectChanges();
  };

  it('a manager adds a team and goes on to its page', async () => {
    await open('/teams');
    answer(next('GET', API.teams.all), page([team(), withTarek({ teamId: 8, isActive: true })]));
    expect(root().querySelector('optgroup')).toBeNull(); // their own department only
    expect(root().querySelector('tbody a')!.getAttribute('href')).toBe('/teams/7');

    press('Add team');
    submit(); // no name: nothing is sent
    expect(text()).toContain('Enter a name in English, up to 100 characters.');
    type('#nameEn', ' Tech Support ');
    submit();
    const refused = next('POST', API.teams.all);
    expect(refused.request.body).toEqual({ nameEn: 'Tech Support', nameAr: null, description: null });
    answer(refused, { success: false, message: 'This department already has an active team with the name Tech Support.' }, 409);
    expect(root().querySelector('dialog')!.textContent).toContain('already has an active team');

    submit();
    answer(next('POST', API.teams.all), ok(team(), 'Team added.'), 201);
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(team()));
  });

  it('HR sees every department and has no buttons', async () => {
    await open('/teams', ['HrAdmin']);
    answer(next('GET', API.teams.all), page([withTarek({ canEdit: false, isActive: true }), team({ teamId: 9, isActive: true, canEdit: false })]));
    answer(next('GET', API.departments.all), page([{ departmentId: 3, companyId: 1, companyName: 'Alexandria', nameEn: 'IT' }]));
    answer(next('GET', API.me.profile), ok({ positionLevel: null }));
    expect(buttons()).not.toContain('Add team');
    expect(root().querySelectorAll('.attention').length).toBe(1); // active without a Key Person

    const select = root().querySelector<HTMLSelectElement>('select.filter')!;
    select.value = '3';
    select.dispatchEvent(new Event('change'));
    const filtered = next('GET', API.teams.all);
    expect(filtered.request.params.toString()).toBe('page=1&pageSize=20&departmentId=3');
    answer(filtered, page([]));
    expect(text()).toContain('No teams found');
  });

  it('an HR person who leads a department can add a team', async () => {
    await open('/teams', ['HrAdmin', 'Employee']);
    answer(next('GET', API.teams.all), page([]));
    answer(next('GET', API.departments.all), page([]));
    answer(next('GET', API.me.profile), ok({ positionLevel: 'Manager' }));
    expect(buttons()).toContain('Add team');
  });

  it('loads the team when its address is opened directly', async () => {
    await open('/in-layout/7');
    answer(next('GET', API.teams.one(7)), ok(team()));
    expect(text()).toContain('Tech Support');
  });

  it('HR has no buttons on the page of a team', async () => {
    await open('/teams/7', ['HrAdmin']);
    answer(next('GET', API.teams.one(7)), ok(withTarek({ canEdit: false })));
    expect(buttons()).toEqual([]);
    expect(text()).toContain('Only the manager and supervisors of a department change its teams.');
  });

  it('goes from an empty team to an active one', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(team()));
    expect(button('Activate team').disabled).toBe(true);

    press('Add people');
    answer(next('GET', API.teams.possibleMembers(7)), ok([
      { ...ali, positionLevel: 'Employee' }, { ...tarek, positionLevel: 'Supervisor' },
    ]));
    submit(); // nobody is chosen: nothing is sent
    expect(text()).toContain('Choose at least one person.');
    tick(1);
    type('input[type=search]', 'lead'); // the search hides Ali, and the choice stays
    expect(root().querySelectorAll('.person').length).toBe(1);
    tick(2);
    submit();
    const add = next('POST', API.teams.members(7));
    expect(add.request.body).toEqual({ employeeIds: [1, 2] });
    answer(add, ok(team({}, [ali, tarek]), 'Members added.'));
    expect(root().querySelector('dialog')).toBeNull();
    expect(button('Activate team').disabled).toBe(true);

    press('Make Tarek the Key Person'); // the first one: no question
    const key = next('PUT', API.teams.keyPerson(7));
    expect(key.request.body).toEqual({ employeeId: 2 });
    answer(key, ok(withTarek(), 'Key Person saved.'));

    press('Activate team');
    answer(next('POST', API.teams.activate(7)), ok(withTarek({ isActive: true }), 'Team activated.'));
    expect(buttons()).not.toContain('Activate team');
    expect(TestBed.inject(ToastService).toasts().length).toBeGreaterThan(0);
  });

  it('asks before it replaces the Key Person', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true })));
    const confirm = TestBed.inject(ConfirmService);
    press('Make Ali the Key Person');
    expect(confirm.current()!.message).toContain('Tarek stays in the team');
    confirm.close(false);
    await harness.fixture.whenStable();
    server.expectNone(API.teams.keyPerson(7));

    press('Make Ali the Key Person');
    confirm.close(true);
    await harness.fixture.whenStable();
    // Ali left a moment ago: the reason is a toast, and the page shows the team of now.
    answer(next('PUT', API.teams.keyPerson(7)), { success: false, message: 'The Key Person must be a member of the team. Add this person first.' }, 422);
    answer(next('GET', API.teams.one(7)), ok(team({ isActive: true }, [tarek])));
    expect(text()).toContain('No Key Person');
    expect(text()).toContain('Choose one of its members below, with Actions.');
  });

  it('edits the names and the description', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true, nameAr: 'الدعم', description: 'Old' })));
    press('Edit');
    type('#nameEn', 'IT Support');
    type('#description', '');
    submit();
    const save = next('PUT', API.teams.one(7));
    expect(save.request.body).toEqual({ nameEn: 'IT Support', nameAr: 'الدعم', description: null, rowVersion: 'AAE=' });
    answer(save, ok(withTarek({ isActive: true, nameEn: 'IT Support' }), 'Team saved.'));
    expect(root().querySelector('dialog')).toBeNull();
    expect(root().querySelector('h1')!.textContent).toBe('IT Support');
  });

  it('offers to load the team again when somebody else has saved it first', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true })));
    press('Edit');
    type('#nameEn', 'Mine');
    submit();
    const nameEn = () => root().querySelector<HTMLInputElement>('#nameEn')!.value;
    const refuse = () => answer(next('PUT', API.teams.one(7)), {
      success: false, code: 'CHANGED_BY_SOMEBODY_ELSE', message: 'Somebody else has changed this since you opened it. Open it again, then make your change.',
    }, 409);
    refuse();
    expect(text()).toContain('Somebody else has changed this');
    expect(nameEn()).toBe('Mine'); // until they ask for the new one

    // The page behind loads again, as after a press on the bell: the form still has the old version.
    await TestBed.inject(Router).navigateByUrl('/teams/7', { onSameUrlNavigation: 'reload' });
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true, nameEn: 'Theirs', rowVersion: 'AAI=' })));
    submit();
    expect(server.match((r) => r.method === 'PUT').map((r) => (answer(r, { message: 'x', code: 'CHANGED_BY_SOMEBODY_ELSE' }, 409), r.request.body.rowVersion))).toEqual(['AAE=']);
    expect(nameEn()).toBe('Mine');

    press('Load again');
    answer(next('GET', API.teams.one(7)), {}, 503);
    expect(nameEn()).toBe('Mine'); // nothing is lost when it can't load
    press('Load again');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true, nameEn: 'Theirs', rowVersion: 'AAI=' })));
    expect(nameEn()).toBe('Theirs');
    expect(root().querySelector('h1')!.textContent).toBe('Theirs');
    expect(buttons()).not.toContain('Load again');

    type('#nameEn', 'Ours');
    submit();
    const save = next('PUT', API.teams.one(7));
    expect(save.request.body.rowVersion).toBe('AAI=');
    answer(save, { success: false, message: 'This department already has an active team with the name Ours.' }, 409);
    expect(text()).toContain('already has an active team');
    expect(buttons()).not.toContain('Load again'); // the name is taken: loading does not help
  });

  it('removes a member, but not the Key Person of an active team', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true })));
    expect(button('Remove Tarek from the team')).toBeUndefined();
    expect(text()).toContain('To remove the Key Person, choose another one first.');
    press('Remove Ali from the team');
    TestBed.inject(ConfirmService).close(true);
    await harness.fixture.whenStable();
    answer(next('POST', API.teams.removeMember(7, 1)), ok(team({ isActive: true, keyPersonEmployeeId: 2, keyPersonName: 'Tarek' }, [{ ...tarek, isKeyPerson: true }])));
    expect(text()).not.toContain('Ali');
  });

  it('lets the Key Person go while the team is not active', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek()));
    expect(button('Remove Tarek from the team')).toBeDefined();
  });

  it('closes a team with a reason, and opens it again with new people', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true })));
    press('Close team');
    type('#reason', '  ');
    submit(); // nothing is sent
    expect(text()).toContain('Enter the reason.');
    type('#reason', ' Joined with Networks ');
    submit();
    const close = next('POST', API.teams.deactivate(7));
    expect(close.request.body).toEqual({ reason: 'Joined with Networks' });
    const closed = { deactivatedAt: '2026-12-31T10:00:00Z', deactivatedByName: 'Heba', deactivationReason: 'Joined with Networks' };
    answer(close, ok(team(closed), 'Team deactivated.'));
    expect(text()).toMatch(/Closed on 31 Dec 2026 by Heba\. ?Reason: Joined with Networks/);
    expect(buttons()).not.toContain('Close team');
    expect(button('Open team again').disabled).toBe(true);

    // Somebody else has chosen new people in the meantime.
    await TestBed.inject(Router).navigate(['/teams', 7], { onSameUrlNavigation: 'reload' });
    answer(next('GET', API.teams.one(7)), ok(withTarek(closed)));
    press('Open team again');
    answer(next('POST', API.teams.activate(7)), ok(withTarek({ isActive: true }), 'Team activated.'));
    expect(text()).not.toContain('Closed on');
  });

  it('says why when somebody else has just closed the team', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true })));
    press('Close team');
    type('#reason', 'Not needed');
    submit();
    answer(next('POST', API.teams.deactivate(7)), { success: false, message: 'This team is not active. Open the team again.' }, 409);
    answer(next('GET', API.teams.one(7)), ok(team({ deactivatedAt: '2026-12-31T10:00:00Z', deactivatedByName: 'Tarek' })));
    expect(root().querySelector('dialog')!.textContent).toContain('This team is not active.');
    expect(text()).toContain('Closed on 31 Dec 2026 by Tarek.');
  });

  it('shows HR a closed team without a reason and without buttons', async () => {
    await open('/teams/7', ['HrAdmin']);
    answer(next('GET', API.teams.one(7)), ok(team({ canEdit: false, deactivatedAt: '2026-12-31T10:00:00Z', deactivatedByName: 'Heba' })));
    expect(text()).toContain('Closed on 31 Dec 2026 by Heba.');
    expect(text()).not.toContain('Reason');
    expect(buttons()).toEqual([]);
  });

  it('loads the list again when somebody was faster, and keeps the choices that still fit', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(team()));
    press('Add people');
    answer(next('GET', API.teams.possibleMembers(7)), ok([{ ...ali, positionLevel: 'Employee' }, { ...tarek, positionLevel: 'Supervisor' }]));
    tick(1);
    tick(2);
    submit();
    answer(next('POST', API.teams.members(7)), { success: false, message: 'One of these people is in the team already. Open the team again.' }, 409);
    answer(next('GET', API.teams.possibleMembers(7)), ok([{ ...tarek, positionLevel: 'Supervisor' }]));
    answer(next('GET', API.teams.one(7)), ok(team({}, [ali])));
    const dialog = root().querySelector('dialog')!.textContent!;
    expect(dialog).toContain('is in the team already');
    expect(dialog).toContain('1 person chosen');
  });

  it('loads again when the bell opens the same team, and shows another team on another address', async () => {
    await open('/teams/7');
    answer(next('GET', API.teams.one(7)), ok(withTarek({ isActive: true })));
    const router = TestBed.inject(Router);
    await router.navigate(['/teams', 7], { onSameUrlNavigation: 'reload' });
    answer(next('GET', API.teams.one(7)), ok(team({ isActive: true }, [ali])));
    expect(text()).toContain('No Key Person');

    await router.navigate(['/teams', 8]);
    harness.detectChanges();
    expect(text()).not.toContain('Tech Support'); // not the old team under the new address
    answer(next('GET', API.teams.one(8)), { success: false, message: 'This team does not exist.' }, 404);
    expect(text()).toContain('This team does not exist.');
  });
});
