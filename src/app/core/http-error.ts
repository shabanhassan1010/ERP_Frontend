import { HttpErrorResponse } from '@angular/common/http';

// The message of the server, or our own words when it sent none. Says what happened and what to do.
// It never returns an empty text: an error that nobody sees is worse than a general one.
export function errorText(error: HttpErrorResponse, fallback = fallbackMessage(error)): string {
  return serverMessage(error.error) || fallback;
}

// 400 has a message for each field, and those say more than the general one.
function serverMessage(body: any): string {
  const fields = body?.errors && typeof body.errors === 'object' ? Object.values(body.errors).flat() : [];

  return fields.filter(Boolean).join(' ') || body?.message || body?.detail || body?.title || '';
}

function fallbackMessage(error: HttpErrorResponse): string {
  if (gotNoAnswer(error))
    return "The ERP server isn't answering. Wait a moment, then try again. If it keeps happening, tell your system administrator.";
  if (error.status === 401)
    return 'Your session has ended. Sign in again.';
  if (error.status === 403)
    return "You don't have access to this.";
  if (error.status === 404)
    return "We couldn't find this record. Someone may have removed it.";
  if (error.status === 429)
    return 'Too many tries. Wait a minute, then try again.';

  return 'Something went wrong on the server. Try again in a moment.';
}

// 0 = no connection at all. When only the API is stopped, a proxy between it and the page answers:
// with 502 to 504, or with an empty 500 from the proxy of "npm start". The API itself never sends an empty 500.
function gotNoAnswer(error: HttpErrorResponse): boolean {
  return [0, 502, 503, 504].includes(error.status) || (error.status === 500 && !error.error);
}
