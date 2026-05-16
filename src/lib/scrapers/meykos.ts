
import type { Scraper } from './types';
import type { ScraperResult } from '../../types/medicine';

/**
 * Meykos scraper — Currently non-functional.
 * 
 * Meykos uses DataTables (jQuery) to load product data via client-side JavaScript.
 * The HTML response contains an empty <table> that gets populated by JS.
 * We couldn't discover their admin-ajax action name (tried 8 variants, all return "0").
 * 
 * TODO: Reverse-engineer the DataTables AJAX source or find the correct action name.
 * Their WordPress ajax URL is: https://meykos.com/wp-admin/admin-ajax.php
 */
export class MeykosScraper implements Scraper {
    name = 'Meykos';
    baseUrl = 'https://meykos.com';

    async scrape(query: string): Promise<ScraperResult[]> {
        const startTime = Date.now();
        try {
            // Try the admin-ajax approach (same pattern as Cruz Verde)
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);

            const formData = new URLSearchParams();
            formData.append('action', 'mk_search_products');
            formData.append('cadena', query);
            formData.append('criterio', 'TODOS');

            const response = await fetch(`${this.baseUrl}/wp-admin/admin-ajax.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'X-Requested-With': 'XMLHttpRequest',
                    'Origin': this.baseUrl,
                    'Referer': `${this.baseUrl}/catalogo-de-productos/`,
                },
                body: formData.toString(),
                signal: controller.signal,
            });

            clearTimeout(timeout);

            const text = await response.text();
            
            // If response is "0" or empty, the action name is wrong
            if (!text || text === '0' || text.length < 5) {
                console.log(`[Meykos] API returned empty/invalid response (${Date.now() - startTime}ms) — scraper needs update`);
                return [];
            }

            // If we get JSON data, parse it
            const data = JSON.parse(text);
            if (!Array.isArray(data)) {
                console.log(`[Meykos] Unexpected format in ${Date.now() - startTime}ms`);
                return [];
            }

            // Map to ScraperResult (adapt field names if/when API is discovered)
            const results: ScraperResult[] = data
                .filter((p: any) => p.NOMBRE && (p.PRECIO_REGULAR > 0 || p.PRECIO_OFERTA > 0))
                .map((p: any) => ({
                    pharmacy: 'Meykos',
                    medicine: (p.NOMBRE || '').trim(),
                    price: Math.round((p.PRECIO_OFERTA || p.PRECIO_REGULAR) * 100) / 100,
                    brand: p.LABORATORIO || '',
                    presentation: '',
                    inStock: true,
                    url: `${this.baseUrl}/catalogo-de-productos/?criterio=TODOS&cadena=${encodeURIComponent(query)}`,
                    image: p.IMAGEN || '',
                }));

            console.log(`[Meykos] ${results.length} products in ${Date.now() - startTime}ms`);
            return results;

        } catch (error: any) {
            if (error.name === 'AbortError') {
                console.error(`[Meykos] Timeout (10s)`);
            } else if (error instanceof SyntaxError) {
                // Not JSON — expected when action name is wrong
                console.log(`[Meykos] No JSON response (${Date.now() - startTime}ms)`);
            } else {
                console.error(`[Meykos] Error (${Date.now() - startTime}ms):`, error.message);
            }
            return [];
        }
    }
}
