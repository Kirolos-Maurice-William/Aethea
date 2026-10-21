import React, { useState } from 'react';
import { motion } from 'framer-motion';

import { Article } from './index';

export default function ResearchCard({ article, onChatClick }: { article: Article, onChatClick?: () => void }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const verdictConfig = {
    supports: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'FACT' },
    refutes: { bg: 'bg-rose-50', text: 'text-rose-700', label: 'MYTH' },
    mixed: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'MIXED' },
  };

  const config = verdictConfig[article.verdict as keyof typeof verdictConfig] || verdictConfig.mixed;
  const summaryText = article.plainSummary || '';
  const pubYear = article.publishedAt ? new Date(article.publishedAt).getFullYear() : '';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="flex flex-col h-full rounded-lg border border-sand-200 p-6 shadow-sm transition-colors bg-surface-card"
    >
      {/* Top Badge Row */}
      <div className="flex justify-between items-center mb-3">
        <span className={`px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase rounded ${config.bg} ${config.text}`}>
          {config.label}
        </span>
        <span className="text-[11px] uppercase tracking-wider text-sand-400 font-semibold">
          {article.openAlexId ? 'OpenAlex' : 'PubMed'}
        </span>
      </div>

      {/* Main Title */}
      <h3 className="font-serif text-xl text-sand-900 leading-snug mb-3">
        {article.title}
      </h3>

      {article.claim && (
        <p className="text-xs font-semibold text-sand-500 mb-3">
          Claim evaluated: <span className="italic font-normal text-sand-700">"{article.claim}"</span>
        </p>
      )}

      {/* Plain Summary (Flat — no nested container) */}
      <div className="mb-5">
        <motion.div layout>
          <p className={`text-sm text-sand-700 leading-relaxed ${isExpanded ? '' : 'line-clamp-3'}`}>
            {summaryText}
          </p>
        </motion.div>
        
        {summaryText.length > 150 && (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-2 text-xs font-semibold text-amber-700 hover:text-amber-900 flex items-center gap-1 transition-colors"
          >
            {isExpanded ? 'Show Less' : 'Read More'}
            <svg 
              className={`w-3 h-3 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>

      {/* Scientific Source Info & Actions */}
      <div className="pt-4 mt-auto border-t border-sand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-sand-500 font-medium truncate">
          {article.journal || 'Peer-Reviewed Journal'}{pubYear ? ` • ${pubYear}` : ''}
        </p>

        <div className="flex items-center gap-2 shrink-0">
          {article.url && (
            <a 
              href={article.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="px-4 py-2 text-center text-xs font-semibold tracking-wide uppercase rounded-md bg-sand-100 text-sand-700 hover:bg-sand-200 transition-colors"
            >
              Read Study
            </a>
          )}
          <button
            onClick={onChatClick}
            className="px-4 py-2 text-center text-xs font-semibold tracking-wide uppercase rounded-md bg-nescafe text-white hover:bg-nescafe-hover transition-colors flex items-center justify-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            Ask AI
          </button>
        </div>
      </div>
    </motion.div>
  );
}
