
import type { Scraper } from './types';
import type { ScraperResult } from '../../types/medicine';
import https from 'https';

// Persistent keep-alive agent — reuses TCP+TLS connections across requests
// First request: ~11s (DNS + TLS handshake to Guatemala server)
// Subsequent requests: ~4s (connection reused)
const galenoAgent = new https.Agent({
    rejectUnauthorized: false,  // Galeno has invalid SSL certificate
    keepAlive: true,
    maxSockets: 3,
    timeout: 15000,
});

export class GalenoScraper implements Scraper {
    name = 'Farmacias Galeno';
    baseUrl = 'https://farmaciasgaleno.com.gt';

    async scrape(query: string): Promise<ScraperResult[]> {
        const startTime = Date.now();
        const base64Query = Buffer.from(query).toString('base64');

        try {
            const data = await this.fetchApi(base64Query);

            const results: ScraperResult[] = data
                .filter(p => p.PrecioConIva > 0 && p.PRODNombre)
                .map(p => ({
                    pharmacy: 'Farmacias Galeno',
                    medicine: p.PRODNombre.trim().replace(/^\*/, '').trim(),
                    price: Math.round(p.PrecioConIva * 100) / 100,
                    brand: p.LABNOMBRE || '',
                    presentation: p.PRPUMDId || '',
                    inStock: true,
                    url: `${this.baseUrl}/Productos/Buscar/${base64Query}`,
                    image: '',
                }));

            console.log(`[Galeno] ${results.length} products in ${Date.now() - startTime}ms`);
            return results;

        } catch (error: any) {
            console.error(`[Galeno] Error (${Date.now() - startTime}ms):`, error.message);
            return [];
        }
    }

    private fetchApi(base64Query: string): Promise<GalenoProduct[]> {
        return new Promise((resolve, reject) => {
            const url = `${this.baseUrl}/Productos/GetGeneral?Nombre=${encodeURIComponent(base64Query)}&Tipo=4`;

            const req = https.get(url, {
                agent: galenoAgent,  // Reuse connections!
                headers: {
                    'Accept': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Referer': this.baseUrl,
                    'Connection': 'keep-alive',
                },
            }, (res) => {
                let body = '';
                res.on('data', (chunk) => body += chunk);
                res.on('end', () => {
                    try {
                        resolve(JSON.parse(body) as GalenoProduct[]);
                    } catch {
                        reject(new Error(`Parse error: ${body.substring(0, 100)}`));
                    }
                });
            });

            req.on('error', (err) => reject(err));
            req.setTimeout(15000, () => {
                req.destroy();
                reject(new Error('Galeno timed out (15s)'));
            });
        });
    }

    /**
     * Pre-warm the connection (DNS + TLS) so first real search is faster.
     * Call this once at server startup.
     */
    async warmup(): Promise<void> {
        try {
            await this.fetchApi(Buffer.from('test').toString('base64'));
            console.log('[Galeno] Connection pre-warmed ✅');
        } catch {
            // Ignore warmup errors
        }
    }
}

interface GalenoProduct {
    PRPPRODId: number;
    LABNOMBRE: string;
    PRPUMDId: string;
    PRPPrecio: number;
    PrecioConIva: number;
    PRODNombre: string;
    IVA: number;
    Orden: number;
    PRODReqPrescripcion: number;
    MODALIDAD: string;
    txt_Button: string;
    txt_Detalle: string;
    Descuento: string;
    PRPPrecioUnitarioConIvaSinPromocion: number;
    PRMId: number;
}
