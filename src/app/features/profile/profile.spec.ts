import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API } from '../../core/api/api-endpoints';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { ToastService } from '../../core/services/toast.service';
import { Profile } from './profile';

describe('the profile', () => {
  let server: HttpTestingController;
  let fixture: ComponentFixture<Profile>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
  });

  afterEach(() => server.verify());

  const answer = (body: object, status = 200) => {
    server.expectOne(API.me.profile).flush(body, { status, statusText: 'x' });
    fixture.detectChanges();
  };
  const labels = () => [...fixture.nativeElement.querySelectorAll('dt')].map((label: HTMLElement) => label.textContent);

  it('shows the position under the login roles', () => {
    answer({ data: { positionLevel: 'Supervisor' } });
    expect(labels()).toEqual(['Name', 'User name', 'Login roles', 'Position', 'Password']);
    expect(fixture.nativeElement.textContent).toContain('Supervisor');
  });

  it('has no position for a login without an employee', () => {
    answer({ data: { positionLevel: null } });
    expect(labels()).toEqual(['Name', 'User name', 'Login roles', 'Password']);
  });

  it('says why the position is missing, and keeps the rest of the page', () => {
    answer({ message: 'Something went wrong.' }, 500);
    expect(labels()).toEqual(['Name', 'User name', 'Login roles', 'Password']);
    expect(TestBed.inject(ToastService).toasts().length).toBe(1);
  });
});
