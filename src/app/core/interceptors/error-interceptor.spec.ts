import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Login } from '../../features/auth/login/login';
import { API } from '../api/api-endpoints';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { authInterceptor } from './auth-interceptor';
import { inBackground } from './background';
import { errorInterceptor } from './error-interceptor';
import { shownOnPage } from './shown-on-page';

const NOT_ANSWERING = "The ERP server isn't answering. Wait a moment, then try again. If it keeps happening, tell your system administrator.";

// The two interceptors together, in the order of app.config.ts.
describe('every error reaches the person', () => {
  let http: HttpClient;
  let server: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = () => {}; // jsdom has none
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    server.verify();
  });

  const toasts = () => TestBed.inject(ToastService).toasts().map((toast) => toast.text);
  const refuse = (url: string, status: number, body: object | null) =>
    server.expectOne(url).flush(body, { status, statusText: 'x' });
  const post = (options = {}) => http.post('/data', null, options).subscribe({ error: () => {} });

  it.each([400, 403, 404, 409, 422, 429, 500])('shows the message of the server for a %i', (status) => {
    post();
    refuse('/data', status, { success: false, message: 'Record the owner of this company first.' });
    expect(toasts()).toEqual(['Record the owner of this company first.']);
  });

  it('shows the message of every wrong field for a 400', () => {
    post();
    refuse('/data', 400, { message: 'Validation failed.', errors: { code: ['Code is long.'], nameEn: ['Name is empty.'] } });
    expect(toasts()).toEqual(['Code is long. Name is empty.']);
  });

  it('never shows an empty message', () => {
    post();
    refuse('/data', 422, { success: false, message: '', errors: {} });
    expect(toasts()).toEqual(['Something went wrong on the server. Try again in a moment.']);
  });

  it('says once that the server is not answering, when several requests fail together', () => {
    post();
    http.get('/other').subscribe({ error: () => {} });
    server.expectOne('/data').error(new ProgressEvent('error')); // no connection
    refuse('/other', 500, null); // the proxy of "npm start", when the API is stopped
    expect(toasts()).toEqual([NOT_ANSWERING]);
  });

  it('leaves the message to the page, except when that page is closed', () => {
    post(shownOnPage());
    refuse('/data', 422, { message: 'Shown in the form.' });
    post(inBackground());
    refuse('/data', 500, { message: 'Nobody asked for this.' });
    expect(toasts()).toEqual([]);

    post(shownOnPage());
    refuse('/data', 403, { message: 'Only HR can do this.' });
    expect(toasts()).toEqual(['Only HR can do this.']);
  });

  it('says why the sign-in page opens when the session has ended', () => {
    post(shownOnPage());
    refuse('/data', 401, null);
    refuse(API.auth.refresh, 401, null);
    vi.advanceTimersByTime(300);
    refuse(API.auth.refresh, 401, null);
    expect(toasts()).toEqual(['Your session has ended. Sign in again.']);
  });

  it('does not say that the session has ended when only the refresh got no answer', () => {
    post();
    refuse('/data', 401, null);
    refuse(API.auth.refresh, 500, null);
    expect(toasts()).toEqual([NOT_ANSWERING]);
  });

  it('says when the first page can not continue the session, but not when there is none', () => {
    const auth = TestBed.inject(AuthService);
    auth.restore().subscribe();
    refuse(API.auth.refresh, 401, null);
    vi.advanceTimersByTime(300);
    refuse(API.auth.refresh, 401, null);
    expect(toasts()).toEqual([]);

    auth.restore().subscribe();
    refuse(API.auth.refresh, 500, null);
    expect(toasts()).toEqual([NOT_ANSWERING]);
  });

  it('does not blame the password when the server is stopped', () => {
    const page = TestBed.createComponent(Login);
    const signIn = (status: number) => {
      page.componentInstance.form.setValue({ userNameOrEmail: 'sara', password: 'x' });
      page.componentInstance.submit();
      refuse(API.auth.login, status, null);
      page.detectChanges();
      return page.nativeElement.querySelector('.notice-error').textContent;
    };

    expect(signIn(500)).toBe(NOT_ANSWERING);
    expect(signIn(401)).toContain('password is incorrect');
    expect(toasts()).toEqual([]);
  });
});
