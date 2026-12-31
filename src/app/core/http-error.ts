import { HttpErrorResponse } from '@angular/common/http';
import { serverText, texts } from './i18n/language';

// The message of the server, or our own words when it sent none. Says what happened and what to do.
// It never returns an empty text: an error that nobody sees is worse than a general one.
export function errorText(error: HttpErrorResponse, fallback = fallbackMessage(error)): string {
  return serverMessage(error.error) || fallback;
}

// Somebody else saved the same row after this person opened it, so this save would wipe out their change.
// The form then offers to load it again. A 409 without this code is another rule, such as a name that is taken.
export function changedBySomebodyElse(error: HttpErrorResponse): boolean {
  return error.status === 409 && error.error?.code === 'CHANGED_BY_SOMEBODY_ELSE';
}

// 400 has a message for each field, and those say more than the general one.
function serverMessage(body: any): string {
  const fields = body?.errors && typeof body.errors === 'object' ? (Object.values(body.errors).flat() as string[]) : [];

  return fields.filter(Boolean).map(serverText).join(' ') || serverText(body?.message || body?.detail || body?.title || '');
}

function fallbackMessage(error: HttpErrorResponse): string {
  const t = texts().errors;

  if (gotNoAnswer(error))
    return t.noAnswer;
  if (error.status === 401)
    return t.sessionEnded;
  if (error.status === 403)
    return t.noAccess;
  if (error.status === 404)
    return t.notFound;
  if (error.status === 429)
    return t.tooManyTries;

  return t.unknown;
}

// 0 = no connection at all. When only the API is stopped, a proxy between it and the page answers:
// with 502 to 504, or with an empty 500 from the proxy of "npm start". The API itself never sends an empty 500.
function gotNoAnswer(error: HttpErrorResponse): boolean {
  return [0, 502, 503, 504].includes(error.status) || (error.status === 500 && !error.error);
}
