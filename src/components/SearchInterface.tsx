
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { PharmacyCard } from './PharmacyCard';
import { Search, Loader2, AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ScraperResult } from '../types/medicine';
import { motion, AnimatePresence } from 'framer-motion';

interface PharmacyStatus {
    name: string;
    status: 'pending' | 'loading' | 'done' | 'error';
    count: number;
    time: number;
}

const PHARMACIES = ['Farmacias Galeno', 'Cruz Verde', 'Meykos'];

export default function SearchInterface() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<ScraperResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const [pharmacyStatus, setPharmacyStatus] = useState<PharmacyStatus[]>([]);
    const [totalTime, setTotalTime] = useState(0);
    const [cached, setCached] = useState(false);

    // Autocomplete
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [selectedSuggestion, setSelectedSuggestion] = useState(-1);
    const suggestionsRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const eventSourceRef = useRef<EventSource | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout>>();

    // Autocomplete fetch with debounce
    const fetchSuggestions = useCallback((value: string) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (value.length < 2) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }
        debounceRef.current = setTimeout(async () => {
            try {
                const res = await fetch(`/api/suggest?q=${encodeURIComponent(value)}`);
                const data = await res.json();
                setSuggestions(data);
                setShowSuggestions(data.length > 0);
                setSelectedSuggestion(-1);
            } catch {
                setSuggestions([]);
            }
        }, 150);
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setQuery(value);
        fetchSuggestions(value);
    };

    const selectSuggestion = (suggestion: string) => {
        setQuery(suggestion);
        setShowSuggestions(false);
        setSuggestions([]);
        // Auto-search
        setTimeout(() => {
            doSearch(suggestion);
        }, 50);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!showSuggestions || suggestions.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedSuggestion(prev => Math.min(prev + 1, suggestions.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedSuggestion(prev => Math.max(prev - 1, -1));
        } else if (e.key === 'Enter' && selectedSuggestion >= 0) {
            e.preventDefault();
            selectSuggestion(suggestions[selectedSuggestion]);
        } else if (e.key === 'Escape') {
            setShowSuggestions(false);
        }
    };

    // Close suggestions when clicking outside
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const doSearch = (searchQuery: string) => {
        if (!searchQuery.trim()) return;

        // Close any existing SSE connection
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
        }

        setLoading(true);
        setError('');
        setHasSearched(true);
        setResults([]);
        setCached(false);
        setTotalTime(0);
        setShowSuggestions(false);
        setPharmacyStatus(PHARMACIES.map(name => ({ name, status: 'loading', count: 0, time: 0 })));

        const es = new EventSource(`/api/search-stream?q=${encodeURIComponent(searchQuery.trim())}`);
        eventSourceRef.current = es;

        es.addEventListener('results', (event) => {
            const data = JSON.parse(event.data);

            if (data.cached) {
                // Cache hit — all results at once
                setResults(data.results);
                setCached(true);
                setPharmacyStatus(PHARMACIES.map(name => ({ name, status: 'done', count: 0, time: 0 })));
                return;
            }

            // Streaming result from a single pharmacy
            setResults(prev => {
                const combined = [...prev, ...data.results];
                // Re-sort by relevance + price
                const lowerQuery = searchQuery.toLowerCase();
                const queryWords = lowerQuery.split(/\s+/);
                return combined.sort((a, b) => {
                    const aName = a.medicine.toLowerCase();
                    const bName = b.medicine.toLowerCase();
                    const aScore = queryWords.filter((w: string) => aName.includes(w)).length;
                    const bScore = queryWords.filter((w: string) => bName.includes(w)).length;
                    if (aScore !== bScore) return bScore - aScore;
                    return a.price - b.price;
                });
            });

            setPharmacyStatus(prev => prev.map(p =>
                p.name === data.pharmacy
                    ? { ...p, status: 'done', count: data.total, time: data.time }
                    : p
            ));
        });

        es.addEventListener('error', (event) => {
            try {
                const data = JSON.parse((event as MessageEvent).data);
                setPharmacyStatus(prev => prev.map(p =>
                    p.name === data.pharmacy
                        ? { ...p, status: 'error', time: data.time }
                        : p
                ));
            } catch {
                // SSE connection error
            }
        });

        es.addEventListener('done', (event) => {
            const data = JSON.parse(event.data);
            setTotalTime(data.time);
            setLoading(false);
            es.close();
        });

        es.onerror = () => {
            setLoading(false);
            setError('Error de conexión con el servidor.');
            es.close();
        };
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        doSearch(query);
    };

    const bestPrice = results.length > 0 ? Math.min(...results.filter(r => r.inStock).map(r => r.price)) : 0;

    return (
        <div className="w-full max-w-7xl mx-auto px-4 z-10 relative">
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="relative group max-w-3xl mx-auto mb-8">
                <div className="absolute -inset-1 bg-gradient-to-r from-teal-400 to-blue-500 dark:from-teal-500 dark:to-indigo-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-1000"></div>
                <div className="relative flex items-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-black/30 p-2 transition-transform transform group-hover:scale-[1.01]" ref={suggestionsRef}>
                    <div className="pl-4 text-slate-400 dark:text-slate-500">
                        <Search size={24} />
                    </div>

                    <Input
                        ref={inputRef}
                        value={query}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                        placeholder="Buscar medicamento... ej: acetaminofen, ibuprofeno"
                        className="h-14 text-lg bg-transparent border-0 focus:ring-0 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-slate-800 dark:text-slate-100 w-full font-medium"
                        autoComplete="off"
                    />

                    <div className="pr-1">
                        <Button
                            type="submit"
                            size="lg"
                            className="h-12 px-8 rounded-xl bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-600 font-bold tracking-wide transition-all shadow-lg shadow-teal-600/20"
                            disabled={loading}
                        >
                            {loading ? <Loader2 className="animate-spin" size={20} /> : 'BUSCAR'}
                        </Button>
                    </div>

                    {/* Autocomplete Dropdown */}
                    <AnimatePresence>
                        {showSuggestions && suggestions.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.15 }}
                                className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-50"
                            >
                                {suggestions.map((suggestion, i) => (
                                    <button
                                        key={suggestion}
                                        type="button"
                                        onClick={() => selectSuggestion(suggestion)}
                                        className={`w-full text-left px-5 py-3 text-sm font-medium transition-colors flex items-center gap-3
                                            ${i === selectedSuggestion
                                                ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                            }`}
                                    >
                                        <Search size={14} className="text-slate-400 dark:text-slate-500 flex-shrink-0" />
                                        {suggestion}
                                    </button>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </form>

            {/* Pharmacy Status Indicators */}
            <AnimatePresence>
                {hasSearched && pharmacyStatus.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-wrap justify-center gap-3 mb-6 max-w-3xl mx-auto"
                    >
                        {pharmacyStatus.map((p) => (
                            <motion.div
                                key={p.name}
                                layout
                                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all
                                    ${p.status === 'done' ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' :
                                      p.status === 'error' ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400' :
                                      p.status === 'loading' ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400' :
                                      'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                                    }`}
                            >
                                {p.status === 'loading' && <Loader2 size={12} className="animate-spin" />}
                                {p.status === 'done' && <CheckCircle2 size={12} />}
                                {p.status === 'error' && <XCircle size={12} />}
                                {p.status === 'pending' && <Clock size={12} />}
                                <span>{p.name}</span>
                                {p.status === 'done' && <span className="opacity-60">({p.count})</span>}
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {error && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold border border-red-100 dark:border-red-800 max-w-3xl mx-auto mb-8"
                >
                    <AlertCircle size={18} /> {error}
                </motion.div>
            )}

            {/* Results count + cache + time */}
            {!loading && hasSearched && results.length > 0 && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center mb-6"
                >
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold">
                        {results.length} resultados para "<span className="text-teal-600 dark:text-teal-400">{query}</span>"
                        {totalTime > 0 && <span className="text-slate-400 dark:text-slate-500"> · {(totalTime / 1000).toFixed(1)}s</span>}
                        {cached && <span className="ml-2 text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full">⚡ Cache</span>}
                    </p>
                </motion.div>
            )}

            <AnimatePresence mode="wait">
                {/* Skeleton loading */}
                {loading && results.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                    >
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700 shadow-sm">
                                <div className="h-48 bg-slate-100 dark:bg-slate-700 rounded-2xl animate-pulse mb-4" />
                                <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded w-3/4 animate-pulse mb-2" />
                                <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded w-1/2 animate-pulse" />
                            </div>
                        ))}
                    </motion.div>
                )}

                {/* No results */}
                {!loading && hasSearched && results.length === 0 && !error && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center py-20"
                    >
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
                            <Search className="text-slate-300 dark:text-slate-600" size={40} />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Sin resultados</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-lg">
                            No encontramos coincidencias para "<span className="text-teal-600 dark:text-teal-400 font-semibold">{query}</span>".
                        </p>
                    </motion.div>
                )}

                {/* Results grid — shows progressively as SSE delivers data */}
                {results.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-20"
                    >
                        {results.map((result, index) => (
                            <motion.div
                                key={`${result.pharmacy}-${result.medicine}-${index}`}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: Math.min(index * 0.02, 0.5) }}
                            >
                                <PharmacyCard
                                    result={result}
                                    isBestPrice={result.price === bestPrice && result.inStock}
                                />
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
