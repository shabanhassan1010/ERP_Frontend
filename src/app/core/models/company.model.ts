export interface Company {
  companyId: number;
  code: string; // the server saves it in capital letters
  nameEn: string;
  nameAr: string | null;
  parentCompanyId: number | null; // null = the top company
  parentCompanyName: string | null;
  isActive: boolean;
}

// The same body for a new company and for an edit. A field that is left out is saved as empty.
export interface SaveCompanyRequest {
  code: string;
  nameEn: string;
  nameAr: string | null;
  parentCompanyId: number | null;
}
