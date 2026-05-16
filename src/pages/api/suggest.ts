
import type { APIRoute } from 'astro';
import { getSuggestions } from '../../lib/medicines-db';

export const GET: APIRoute = async ({ url }) => {
    const query = url.searchParams.get('q') || '';
    const suggestions = getSuggestions(query);

    return new Response(JSON.stringify(suggestions), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=3600', // Suggestions don't change often
        },
    });
};
