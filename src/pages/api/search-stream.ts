
import type { APIRoute } from 'astro';
import { GalenoScraper } from '../../lib/scrapers/galeno';
import { CruzVerdeScraper } from '../../lib/scrapers/cruzverde';
import { MeykosScraper } from '../../lib/scrapers/meykos';
import { cache, cacheKey } from '../../lib/cache';
import { normalizeQuery } from '../../lib/normalize';
import type { ScraperResult } from '../../types/medicine';

const scrapers = [
    new GalenoScraper(),
    new CruzVerdeScraper(),
    new MeykosScraper(),
];

// Pre-warm Galeno connection at module load (DNS + TLS handshake)
// This makes the first search ~7s faster
const galeno = scrapers[0] as GalenoScraper;
galeno.warmup().catch(() => {});

export const GET: APIRoute = async ({ url }) => {
    const query = url.searchParams.get('q');

    if (!query || !query.trim()) {
        return new Response('Query parameter "q" is required', { status: 400 });
    }

    const normalizedQuery = normalizeQuery(query);
    const key = cacheKey(normalizedQuery);

    // Check cache — if hit, send all results immediately and close
    const cached = cache.get<ScraperResult[]>(key);

    const stream = new ReadableStream({
        async start(controller) {
            const encoder = new TextEncoder();
            const send = (event: string, data: any) => {
                controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
            };

            if (cached) {
                send('results', {
                    pharmacy: 'cache',
                    results: cached,
                    total: cached.length,
                    cached: true,
                });
                send('done', { total: cached.length, time: 0 });
                controller.close();
                return;
            }

            const startTime = Date.now();
            const allResults: ScraperResult[] = [];

            // Relevance sort helper
            const lowerQuery = normalizedQuery.toLowerCase();
            const queryWords = lowerQuery.split(/\s+/);
            const sortByRelevance = (results: ScraperResult[]) => {
                return results.sort((a, b) => {
                    const aName = a.medicine.toLowerCase();
                    const bName = b.medicine.toLowerCase();
                    const aScore = queryWords.filter(w => aName.includes(w)).length;
                    const bScore = queryWords.filter(w => bName.includes(w)).length;
                    if (aScore !== bScore) return bScore - aScore;
                    return a.price - b.price;
                });
            };

            // Run all scrapers in parallel, streaming results as each completes
            const scraperPromises = scrapers.map(async (scraper) => {
                const scraperStart = Date.now();
                try {
                    const results = await scraper.scrape(normalizedQuery);
                    const sorted = sortByRelevance(results);
                    allResults.push(...sorted);

                    send('results', {
                        pharmacy: scraper.name,
                        results: sorted,
                        total: sorted.length,
                        time: Date.now() - scraperStart,
                    });
                } catch (error: any) {
                    send('error', {
                        pharmacy: scraper.name,
                        message: error.message,
                        time: Date.now() - scraperStart,
                    });
                }
            });

            // Wait for all or timeout
            await Promise.race([
                Promise.all(scraperPromises),
                new Promise<void>((resolve) => setTimeout(resolve, 20000)),
            ]);

            // Cache the combined results
            if (allResults.length > 0) {
                const finalSorted = sortByRelevance(allResults);
                cache.set(key, finalSorted);
            }

            send('done', {
                total: allResults.length,
                time: Date.now() - startTime,
            });

            controller.close();
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no', // Disable nginx buffering
        },
    });
};
