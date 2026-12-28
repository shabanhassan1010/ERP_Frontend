import { HttpContext, HttpContextToken } from '@angular/common/http';

// Marks a request that the screen sends by itself, such as the count on the bell.
// It never refreshes the session. Otherwise a PC left open would never reach the 3 hours without use.
export const BACKGROUND = new HttpContextToken<boolean>(() => false);

export const inBackground = () => ({ context: new HttpContext().set(BACKGROUND, true) });
