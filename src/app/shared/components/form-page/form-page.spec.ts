import { Location } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { openFormGuard } from '../../../core/guards/open-form-guard';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { OpenFormService } from '../../../core/services/open-form.service';
import { FormPage } from './form-page';

@Component({
  imports: [FormPage],
  template: `
    <p>the list</p>
    @if (adding()) {
      <app-form-page heading="Add company" saveLabel="Add" [dirty]="dirty()" (closed)="adding.set(false)">
        <form id="page-form"><input></form>
      </app-form-page>
    }
  `,
})
class List {
  adding = signal(true);
  dirty = signal(false);
}

@Component({ template: 'another page' })
class Other {}

// A form has no address, so these are the ways to lose what was typed.
describe('the page of a form', () => {
  let harness: RouterTestingHarness;
  let list: List;
  let router: Router;
  const form = () => harness.fixture.nativeElement.querySelector('app-form-page');
  const question = () => TestBed.inject(ConfirmService).current();

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'list', component: List, canDeactivate: [openFormGuard] }, { path: '**', component: Other }],
          withRouterConfig({ canceledNavigationResolution: 'computed' }),
        ),
        { provide: AuthService, useValue: { isLoggedIn: () => true } },
      ],
    });
    harness = await RouterTestingHarness.create('/other');
    router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
    list = await harness.navigateByUrl('/list', List);
    harness.detectChanges();
  });

  it('gives its name to the bar at the top, and lets another page open when nothing was typed', async () => {
    expect(TestBed.inject(OpenFormService).current()!.heading()).toBe('Add company');
    await router.navigateByUrl('/other');
    expect(router.url).toBe('/other');
    expect(question()).toBeNull();
    expect(TestBed.inject(OpenFormService).current()).toBeNull();
  });

  it('asks before another page opens when something was typed', async () => {
    list.dirty.set(true);
    harness.detectChanges();

    const staying = router.navigateByUrl('/other');
    await vi.waitFor(() => expect(question()).not.toBeNull());
    TestBed.inject(ConfirmService).close(false);
    await staying;
    expect(router.url).toBe('/list');
    expect(form()).not.toBeNull();

    const leaving = router.navigateByUrl('/other');
    await vi.waitFor(() => expect(question()).not.toBeNull());
    TestBed.inject(ConfirmService).close(true);
    await leaving;
    expect(router.url).toBe('/other');
  });

  it('only closes with the Back button of the browser, and the list stays', async () => {
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(list.adding()).toBe(false));
    await harness.fixture.whenStable();
    expect(router.url).toBe('/list');
    expect(form()).toBeNull();
  });
});
