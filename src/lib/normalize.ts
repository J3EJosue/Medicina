/**
 * Normalize a search query: lowercase, trim, and remove accents/diacritics.
 * This ensures "Acetaminofén" and "acetaminofen" produce the same results.
 */
export function normalizeQuery(query: string): string {
    return query
        .toLowerCase()
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove diacritical marks
        .replace(/\s+/g, ' ');
}
