export interface LookupItem {
  id: number;
  name: string;
  isActive: boolean;
}

// One list per dropdown. Add a line here when a new module needs a new dropdown.
export interface Lookups {
  productCategories: LookupItem[];
  units: LookupItem[];
}
