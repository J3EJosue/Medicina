
import type { Scraper } from './types';
import type { ScraperResult } from '../../types/medicine';

export class CruzVerdeScraper implements Scraper {
    name = 'Cruz Verde';
    baseUrl = 'https://cruzverde.com.gt';

    async scrape(query: string): Promise<ScraperResult[]> {
        const startTime = Date.now();
        try {
            const apiUrl = `${this.baseUrl}/wp-admin/admin-ajax.php`;

            console.log(`[Cruz Verde] POST admin-ajax: "${query}"`);

            const formData = new URLSearchParams();
            formData.append('action', 'cv_search_products');
            formData.append('cadena', query);
            formData.append('criterio', '');

            // Cruz Verde API can take 10-13s to respond — give it 15s
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000);

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Referer': `${this.baseUrl}/resultados-busqueda/?cadena=${encodeURIComponent(query)}`,
                    'Origin': this.baseUrl,
                    'X-Requested-With': 'XMLHttpRequest',
                    'Connection': 'keep-alive',
                },
                body: formData.toString(),
                signal: controller.signal,
            });

            clearTimeout(timeout);

            if (!response.ok) {
                console.error(`[Cruz Verde] HTTP ${response.status}`);
                return [];
            }

            const data = await response.json() as CruzVerdeProduct[];

            if (!Array.isArray(data)) {
                console.error(`[Cruz Verde] Unexpected response format`);
                return [];
            }

            const results: ScraperResult[] = data
                .filter(p => p.NOMBRE && (p.PRECIO_OFERTA > 0 || p.PRECIO_REGULAR > 0))
                .map(p => {
                    const name = p.NOMBRE.trim();
                    const price = p.PRECIO_OFERTA > 0 ? p.PRECIO_OFERTA : p.PRECIO_REGULAR;

                    const presentationMatch = name.match(/(\d+\s*(?:mg|ml|g|mcg|ui|tabletas?|capsulas?|comprimidos?|softgels?|sobres?|tab|caps|amp|jeringa|susp|crema|gel|gotas|jarabe|disp))/i);
                    const presentation = presentationMatch ? presentationMatch[0] : '';

                    let image = p.IMAGEN || '';
                    if (image && !image.startsWith('http')) {
                        image = `https://farmappcia.bofasa.com${image}`;
                    }

                    return {
                        pharmacy: 'Cruz Verde',
                        medicine: name,
                        price: Math.round(price * 100) / 100,
                        brand: p.LABORATORIO || '',
                        presentation,
                        inStock: true,
                        url: `${this.baseUrl}/resultados-busqueda/?cadena=${encodeURIComponent(query)}`,
                        image,
                    };
                });

            console.log(`[Cruz Verde] ${results.length} products in ${Date.now() - startTime}ms`);
            return results;

        } catch (error: any) {
            if (error.name === 'AbortError') {
                console.error(`[Cruz Verde] Timeout (15s)`);
            } else {
                console.error(`[Cruz Verde] Error (${Date.now() - startTime}ms):`, error.message);
            }
            return [];
        }
    }
}

interface CruzVerdeProduct {
    IMAGEN: string;
    CODIGO: string;
    NOMBRE: string;
    PRINCIPIO_ACTIVO: string;
    LABORATORIO: string;
    PRECIO_REGULAR: number;
    PRECIO_OFERTA: number;
}
