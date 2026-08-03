export const CATALOGOS_PAGE_SETTING_KEY = 'catalogos_page';

export interface CatalogosPageContent {
  imageUrl: string | null;
  pdfUrl: string | null;
  pdfButtonLabel: string;
}

export const DEFAULT_CATALOGOS_PAGE_CONTENT: CatalogosPageContent = {
  imageUrl: null,
  pdfUrl: null,
  pdfButtonLabel: 'DESCARGAR',
};
