export interface ScraperResult {
  pharmacy: string;
  medicine: string;
  price: number;
  brand?: string;
  presentation?: string;
  inStock?: boolean;
  url: string;
  image?: string;
}
