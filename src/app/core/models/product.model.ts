// One row in the table.
export interface ProductListItem {
  id: number;
  productCode: string;
  productName: string;
  categoryName: string;
  unitName: string;
  salePrice: number;
  isActive: boolean;
}

// The full record, used by the edit page.
export interface ProductDetails {
  id: number;
  productCode: string;
  productName: string;
  description: string | null;
  categoryId: number;
  unitId: number;
  salePrice: number;
  isActive: boolean;
  rowVersion: string; // sent back on update → the API answers 409 if someone saved first
}

export interface CreateProductRequest {
  productCode: string;
  productName: string;
  description: string | null;
  categoryId: number;
  unitId: number;
  salePrice: number;
}

// The code can't change after creation, so update = create without the code.
export type UpdateProductRequest = Omit<CreateProductRequest, 'productCode'> & { rowVersion: string };

// Filter values are strings because that is what <select> gives back. '' = no filter.
export interface ProductFilters {
  pageNumber: number;
  pageSize: number;
  search: string;
  categoryId: string;
  isActive: string;
}

export const DEFAULT_PRODUCT_FILTERS: ProductFilters = {
  pageNumber: 1,
  pageSize: 10,
  search: '',
  categoryId: '',
  isActive: '',
};
