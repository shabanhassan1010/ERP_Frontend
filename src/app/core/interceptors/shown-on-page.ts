import { HttpContext, HttpContextToken } from '@angular/common/http';

// Marks a request whose error the page shows by itself: a list with "Try again", or a form.
// Then errorInterceptor does not show the same message again as a toast.
// A form in a dialog needs this: a toast would be behind the dialog.
export const SHOWN_ON_PAGE = new HttpContextToken<boolean>(() => false);

export const shownOnPage = () => ({ context: new HttpContext().set(SHOWN_ON_PAGE, true) });
