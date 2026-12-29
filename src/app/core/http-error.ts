import { HttpErrorResponse } from '@angular/common/http';

export function extractErrorMessage(error: HttpErrorResponse, fallback: string): string {
  const body = error.error;

  if (body?.errors && typeof body.errors === 'object') 
  {
    const messages = Object.values(body.errors as Record<string, string[]>).flat();
    if (messages.length) 
      return messages.join(' ');
  }

  return body?.message ?? body?.detail ?? body?.title ?? fallback;
}

// The message of the server, or our own words when it sent none. Says what happened and what to do.
export function errorText(error: HttpErrorResponse): string {
  return extractErrorMessage(error, fallbackMessage(error));
}

function fallbackMessage(error: HttpErrorResponse): string {
  if (error.status === 0)
    return 'The ERP server is not answering. Check that it is running, then try again.';
  if (error.status === 404)
    return 'This record was not found. It may have been removed.';

  return 'The server could not finish this request. Try again in a moment.';
}
