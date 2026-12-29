import { HttpParams } from '@angular/common/http';

// { search: ' alx ', isActive: '', page: 1 }  ──▶  ?search=alx&page=1
// Empty filters are left out: isActive= with no value would be a 400.
export function listParams(filters: object): HttpParams {
  let params = new HttpParams();
  for (const [name, value] of Object.entries(filters)) {
    const text = String(value ?? '').trim();
    if (text) params = params.set(name, text);
  }
  return params;
}
