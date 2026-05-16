
import type { ScraperResult } from '../../types/medicine';

export interface Scraper {
    name: string;
    baseUrl?: string;
    scrape(query: string): Promise<ScraperResult[]>;
}
