// The answer of every list. The server sorts it by the English name.
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

// What every list accepts in the address. '' = not chosen, so it is not sent.
export interface ListFilters {
  search: string;
  isActive: '' | 'true' | 'false';
  page: number;
  pageSize: number; // at most 100
}

export const DEFAULT_LIST_FILTERS: ListFilters = { search: '', isActive: '', page: 1, pageSize: 20 };

// The rows of a dropdown: only active ones, because the server refuses an inactive choice.
// 100 is the most that one request can give.
export const FOR_DROPDOWN: ListFilters = { search: '', isActive: 'true', page: 1, pageSize: 100 };
