
/**
 * In-memory cache with TTL.
 * Stores search results for 5 minutes to avoid hitting pharmacy APIs repeatedly.
 */

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}

class MemoryCache {
    private store = new Map<string, CacheEntry<any>>();
    private readonly DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

    constructor() {
        // Clean expired entries every 60 seconds
        setInterval(() => this.cleanup(), 60000);
    }

    get<T>(key: string): T | null {
        const entry = this.store.get(key);
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return null;
        }
        return entry.data as T;
    }

    set<T>(key: string, data: T, ttlMs?: number): void {
        this.store.set(key, {
            data,
            expiresAt: Date.now() + (ttlMs ?? this.DEFAULT_TTL_MS),
        });
    }

    has(key: string): boolean {
        return this.get(key) !== null;
    }

    get size(): number {
        return this.store.size;
    }

    private cleanup(): void {
        const now = Date.now();
        let cleaned = 0;
        for (const [key, entry] of this.store) {
            if (now > entry.expiresAt) {
                this.store.delete(key);
                cleaned++;
            }
        }
        if (cleaned > 0) {
            console.log(`[Cache] Cleaned ${cleaned} expired entries. ${this.store.size} remaining.`);
        }
    }
}

// Singleton
export const cache = new MemoryCache();

/** Normalize a search query for cache key consistency */
export function cacheKey(query: string): string {
    return query.toLowerCase().trim().replace(/\s+/g, ' ');
}
