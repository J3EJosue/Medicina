
import React from 'react';
import { ExternalLink, XCircle, ShoppingBag } from 'lucide-react';
import type { ScraperResult } from '../types/medicine';
import { motion } from 'framer-motion';

interface PharmacyCardProps {
    result: ScraperResult;
    isBestPrice?: boolean;
}

const PHARMACY_THEMES: Record<string, { color: string, darkColor: string, badge: string, darkBadge: string }> = {
    'Farmacias Galeno': {
        color: 'text-emerald-600',
        darkColor: 'dark:text-emerald-400',
        badge: 'bg-emerald-100 text-emerald-700',
        darkBadge: 'dark:bg-emerald-900/50 dark:text-emerald-300',
    },
    'Cruz Verde': {
        color: 'text-green-600',
        darkColor: 'dark:text-green-400',
        badge: 'bg-green-100 text-green-700',
        darkBadge: 'dark:bg-green-900/50 dark:text-green-300',
    },
    'Meykos': {
        color: 'text-rose-500',
        darkColor: 'dark:text-rose-400',
        badge: 'bg-rose-100 text-rose-700',
        darkBadge: 'dark:bg-rose-900/50 dark:text-rose-300',
    },
};

const DEFAULT_THEME = {
    color: 'text-gray-600', darkColor: 'dark:text-gray-400',
    badge: 'bg-gray-100 text-gray-700', darkBadge: 'dark:bg-gray-800 dark:text-gray-300'
};

export function PharmacyCard({ result, isBestPrice }: PharmacyCardProps) {
    const theme = PHARMACY_THEMES[result.pharmacy] || DEFAULT_THEME;

    return (
        <motion.div
            whileHover={{ y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.15)" }}
            className={`group relative flex flex-col bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border transition-all duration-300
                ${isBestPrice
                    ? 'border-amber-400 dark:border-amber-500 ring-4 ring-amber-400/10 dark:ring-amber-500/20 shadow-xl'
                    : 'border-gray-200 dark:border-slate-700 shadow-sm hover:border-blue-300 dark:hover:border-blue-600'
                }`}
        >
            {isBestPrice && (
                <div className="absolute top-0 right-0 z-20">
                    <div className="bg-amber-500 text-white text-[10px] uppercase font-bold px-3 py-1 rounded-bl-xl shadow-sm">
                        Mejor Precio
                    </div>
                </div>
            )}

            {/* Image Area */}
            <div className="relative h-48 bg-white dark:bg-slate-800 p-6 flex items-center justify-center overflow-hidden border-b border-gray-100 dark:border-slate-700 group-hover:bg-gray-50/50 dark:group-hover:bg-slate-700/30 transition-colors">
                {result.image ? (
                    <img
                        src={result.image}
                        alt={result.medicine}
                        className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-500 group-hover:scale-110"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center text-gray-300 dark:text-slate-600">
                        <ShoppingBag size={48} strokeWidth={1} />
                        <span className="text-xs mt-2 font-medium">Sin imagen</span>
                    </div>
                )}

                {/* Pharmacy Badge */}
                <div className={`absolute bottom-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${theme.badge} ${theme.darkBadge} opacity-90 backdrop-blur-sm`}>
                    {result.pharmacy}
                </div>
            </div>

            {/* Content Area */}
            <div className="flex flex-col flex-grow p-5 space-y-4 bg-white dark:bg-slate-800">
                <div>
                    {result.brand && (
                        <span className="inline-block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">
                            {result.brand}
                        </span>
                    )}
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 text-lg leading-snug line-clamp-2 min-h-[3.5rem]" title={result.medicine}>
                        {result.medicine}
                    </h3>
                    {result.presentation && (
                        <p className="text-sm text-gray-500 dark:text-slate-400 font-medium mt-1">{result.presentation}</p>
                    )}
                </div>

                <div className="mt-auto pt-4 border-t border-gray-100 dark:border-slate-700 flex items-end justify-between">
                    <div>
                        <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider mb-0.5">Precio</p>
                        <span className={`text-2xl font-black tracking-tight ${theme.color} ${theme.darkColor}`}>
                            Q{result.price.toFixed(2)}
                        </span>
                    </div>

                    <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300
                            ${result.inStock
                                ? 'bg-gray-900 dark:bg-slate-600 text-white hover:bg-blue-600 dark:hover:bg-blue-500 hover:scale-110 shadow-lg shadow-gray-900/20'
                                : 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-slate-500 cursor-not-allowed'
                            }`}
                        title={result.inStock ? "Ver en tienda" : "Agotado"}
                    >
                        {result.inStock ? <ExternalLink size={18} /> : <XCircle size={18} />}
                    </a>
                </div>
            </div>

            {/* Stock Status Bar */}
            <div className={`h-1.5 w-full ${result.inStock ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-slate-700'}`} />
        </motion.div>
    );
}
