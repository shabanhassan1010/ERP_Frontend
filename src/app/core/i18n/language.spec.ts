import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DisplayOptions } from '../../layouts/display-options/display-options';
import { Forbidden } from '../../shared/components/forbidden/forbidden';
import { Names } from '../../shared/components/names/names';
import { RichText } from '../../shared/components/rich-text/rich-text';
import { errorText } from '../http-error';
import { setTheme } from '../theme';
import { ar } from './ar';
import { en } from './en';
import { dateText, language, nameOf, serverText, setLanguage, texts } from './language';
import { PageTitle, titleOf } from './page-title';

const page = document.documentElement;
const shown = (text: string | null) => (text ?? '').replace(/[\u2068\u2069]/g, '').replace(/\s+/g, ' ').trim();

afterEach(() => {
  setLanguage('en');
  setTheme('light');
  localStorage.clear();
});

describe('the language', () => {
  it('turns the page around, changes the words at once, and is remembered', () => {
    const fixture = TestBed.createComponent(DisplayOptions);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toBe('العربية');

    button.click();
    fixture.detectChanges();
    expect([page.lang, page.dir, localStorage.getItem('language')]).toEqual(['ar', 'rtl', 'ar']);
    expect(button.textContent).toBe('English');
    expect(texts().common.cancel).toBe('إلغاء');

    button.click();
    expect([page.lang, page.dir, language()]).toEqual(['en', 'ltr', 'en']);
  });

  it('also changes the name of the browser tab while the page is open', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'x', title: titleOf('forbidden'), component: Forbidden }]),
        { provide: TitleStrategy, useExisting: PageTitle },
      ],
    });
    const harness = await RouterTestingHarness.create('/x');
    harness.detectChanges();
    TestBed.tick();
    expect(TestBed.inject(Title).getTitle()).toBe('No access - ERP System');
    setLanguage('ar');
    TestBed.tick();
    expect(TestBed.inject(Title).getTitle()).toBe('غير مسموح - نظام ERP');
  });

  it('shows the Arabic name first, or the English one when there is no Arabic name', () => {
    const fixture = TestBed.createComponent(Names);
    const names = () => {
      fixture.detectChanges();
      return [...fixture.nativeElement.querySelectorAll('span')].map((span: HTMLElement) => span.textContent);
    };
    fixture.componentRef.setInput('of', { nameEn: 'Nada', nameAr: 'ندى' });
    expect(names()).toEqual(['Nada', 'ندى']);
    setLanguage('ar');
    expect(names()).toEqual(['ندى', 'Nada']);
    fixture.componentRef.setInput('of', { nameEn: 'Omar', nameAr: null });
    expect(names()).toEqual(['Omar']);
    expect(nameOf({ nameEn: 'Omar' })).toBe('Omar');
  });

  it('writes a date with the months of the language', () => {
    expect(dateText('2026-12-30')).toBe('30 Dec 2026');
    setLanguage('ar');
    expect(dateText('2026-12-30')).toBe('30 ديسمبر 2026');
    expect(dateText(null)).toBe('');
  });

  it('makes bold parts without reading HTML in a name', () => {
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('text', en.employees.added('<b>Omar</b>', 'IT-1'));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect([...root.querySelectorAll('strong')].map((strong) => strong.textContent)).toEqual(['<b>Omar</b>', 'IT-1']);
    expect(shown(root.textContent)).toBe('<b>Omar</b> was added. The employee code is IT-1.');
  });

  it('counts people the Arabic way', () => {
    const count = (n: number) => ar.dashboard.noHireDate(n);
    expect(count(1)).toContain('شخص واحد');
    expect(count(2)).toContain('شخصان');
    expect(count(5)).toContain('5 أشخاص');
    expect(count(11)).toContain('11 شخصًا');
    expect(count(102)).toContain('102 شخص،');
  });

  it('has Arabic for every text', () => {
    const forgotten: string[] = [];
    const look = (texts: object, english: object, path: string) => {
      for (const [key, value] of Object.entries(texts)) {
        const other = (english as Record<string, unknown>)[key];
        if (typeof value === 'object') look(value, other as object, `${path}${key}.`);
        else if (typeof value === 'string' && value === other && /[a-z]/i.test(value)) forgotten.push(path + key);
      }
    };
    look(ar, en, '');
    expect(forgotten).toEqual([]);
  });
});

describe('the messages of the server', () => {
  const refused = (body: object, status = 422) => shown(errorText(new HttpErrorResponse({ status, error: body })));

  it('stay as they are in English', () => {
    expect(refused({ message: 'This company already has an owner.' })).toBe('This company already has an owner.');
  });

  it('are in Arabic, with their names and numbers', () => {
    setLanguage('ar');
    expect(refused({ message: 'This company already has an owner.' })).toBe('هذه الشركة لها مالك بالفعل.');
    expect(refused({ message: 'The department still has a manager: Sara A. Ali. The place must be free first.' })).toBe(
      'ما زال للقسم مدير: Sara A. Ali. يجب أن يخلو المكان أولًا.',
    );
    expect(refused({ message: "This company can't be deactivated. It still has active companies under it: 1, employees: 5." })).toBe(
      'لا يمكن تعطيل هذه الشركة. ما زال النشط فيها: شركات تابعة: 1، موظفون: 5.',
    );
    expect(refused({ message: 'x', errors: { nameEn: ['Enter the English name.'], code: ['Choose the company.'] } }, 400)).toBe(
      'اكتب الاسم بالإنجليزية. اختر الشركة.',
    );
    expect(shown(serverText('You are the owner of Ak-Group now'))).toBe('أصبحت مالك Ak-Group');
    expect(refused({}, 403)).toBe('ليس لديك صلاحية لهذا.');
    expect(shown(serverText('You are the Key Person of Tech Support'))).toBe('أصبحت مسؤول فريق Tech Support');
    expect(shown(serverText('You are not the Key Person of Tech Support any more'))).toBe('لم تعد مسؤول فريق Tech Support');
    expect(shown(serverText('You are not in Tech Support any more'))).toBe('لم تعد عضوًا في فريق Tech Support');
    expect(shown(serverText('The team Tech Support was closed'))).toBe('أُغلق فريق Tech Support');
    expect(shown(serverText('Tech Support has no Key Person'))).toBe('فريق Tech Support بلا مسؤول');
    expect(shown(serverText('Tarek is not in the team any more. Choose another Key Person.'))).toBe('لم يعد Tarek في الفريق. اختر مسؤولًا آخر.');
  });

  it('about the work domains are in Arabic', () => {
    setLanguage('ar');
    expect(shown(serverText('You are the setup admin of IT'))).toBe('أصبحت مسؤول الإعداد في IT');
    expect(shown(serverText('You are not triage of IT any more'))).toBe('لم تعد موزّع التذاكر في IT');
    expect(shown(serverText('IT has no setup admin'))).toBe('IT بلا مسؤول إعداد');
    expect(shown(serverText('Ahmed does not work in the department any more. Name another one.'))).toBe('لم يعد Ahmed يعمل في القسم. اختر مسؤولًا آخر.');
    expect(shown(serverText('The code IT is used by another department. Choose another one: it is the start of every ticket number.'))).toContain('الكود IT مستخدم لقسم آخر.');
    expect(shown(serverText('The code HR-CAIRO does not fit in a ticket number. Type one of 2 to 10 English letters or digits.'))).toContain('الكود HR-CAIRO لا يصلح');
  });

  it('show in English when they are new, and are never lost', () => {
    setLanguage('ar');
    expect(shown(serverText('A new rule says no.'))).toBe('A new rule says no.');
    expect(refused({}, 500)).toBe('حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.');
  });
});

describe('the dark mode', () => {
  it('is one attribute on the page, and is remembered', () => {
    const fixture = TestBed.createComponent(DisplayOptions);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.icon') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    expect([page.dataset['theme'], button.getAttribute('aria-pressed'), localStorage.getItem('theme')]).toEqual(['dark', 'true', 'dark']);
  });
});
