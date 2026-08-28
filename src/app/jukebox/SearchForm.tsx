"use client";

import { useState, useEffect, useRef } from "react";
import { Search, Music, Loader2, X, ArrowRight } from "lucide-react";

interface SearchResult {
  id: string;
  title: string;
  thumbnail: string;
}

interface SearchFormProps {
  onResultsFound: (results: SearchResult[]) => void;
  onLoading: (isLoading: boolean) => void;
}

export default function SearchForm({ onResultsFound, onLoading }: SearchFormProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Fecha as sugestões ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 1. Busca Sugestões de Texto (Autocomplete)
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length > 1 && isFocused && !isSearching) {
        try {
          const res = await fetch(`/api/jukebox/suggestions?q=${encodeURIComponent(query)}`);
          if (res.ok) {
            const data = await res.json();
            setSuggestions(Array.isArray(data) ? data : []);
          }
        } catch (e) {
          setSuggestions([]);
        }
      } else {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [query, isFocused, isSearching]);

  // 2. Executa a busca real dos 10 vídeos
  async function handleSearch(term: string) {
    if (!term.trim()) return;

    setQuery(term);
    setSuggestions([]);
    setIsFocused(false);
    setIsSearching(true);
    onLoading(true);

    try {
      const res = await fetch(`/api/jukebox/search?q=${encodeURIComponent(term)}`);
      if (res.ok) {
        const results = await res.json();
        onResultsFound(results);
      }
    } catch (error) {
      console.error("Erro ao buscar vídeos:", error);
      onResultsFound([]);
    } finally {
      setIsSearching(false);
      onLoading(false);
    }
  }

  return (
    <div className="relative w-full" ref={searchRef}>
      <form 
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch(query);
        }}
        className={`relative flex items-center transition-all duration-500 ${isFocused ? 'scale-[1.01]' : ''}`}
      >
        <Search className={`absolute left-4 w-4 h-4 transition-colors ${isFocused ? 'text-purple-500' : 'text-gray-600'}`} />
        
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder="Busque por música, artista ou álbum..."
          className="w-full bg-white/[0.03] border border-white/[0.08] text-white pl-11 pr-12 py-3 rounded-xl focus:outline-none focus:border-purple-500/40 focus:bg-white/[0.05] transition-all placeholder:text-gray-700 font-bold shadow-2xl"
        />

        {/* Ícones de Estado (Loading ou Clear) */}
        <div className="absolute right-3.5 flex items-center gap-2">
          {isSearching ? (
            <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
          ) : query && (
            <button 
              type="button"
              onClick={() => { setQuery(""); onResultsFound([]); }}
              className="p-1.5 hover:bg-white/10 rounded-full text-gray-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {/* Dropdown de Sugestões de Texto */}
      {isFocused && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#121215] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2">
          <div className="p-2 max-h-[240px] overflow-y-auto custom-scrollbar">
            {suggestions.map((term, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleSearch(term)}
                className="w-full flex items-center gap-3 p-3 hover:bg-white/[0.04] rounded-xl transition-all text-left group"
              >
                <div className="w-7 h-7 rounded-lg bg-white/[0.03] flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                  <Search className="w-4 h-4 text-gray-600 group-hover:text-purple-400" />
                </div>
                <span className="flex-1 text-xs font-bold text-gray-400 group-hover:text-white truncate">
                  {term}
                </span>
                <ArrowRight className="w-4 h-4 text-gray-800 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}