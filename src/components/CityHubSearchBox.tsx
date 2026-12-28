import React, { useState, useRef, useEffect, useMemo } from "react";
import { MapPin, Search, X, Check, Plus, ChevronDown, Sparkles, Hash } from "lucide-react";
import { CityData } from "../types";
import { STATE_NAMES, STATE_TO_ABBR } from "../data/cities";
import VoiceInputButton from "./VoiceInputButton";

interface CityHubSearchBoxProps {
  currentCityName: string;
  currentCityState?: string;
  allCities: CityData[];
  onSelectCity: (cityName: string, state?: string) => void;
  onAddCustomCity: (newCity: CityData) => void;
  onNotify: (message: string) => void;
}

const POPULAR_HUBS = [
  { name: "Quincy", state: "IL" },
  { name: "Austin", state: "TX" },
  { name: "Dallas", state: "TX" },
  { name: "Houston", state: "TX" },
  { name: "Chicago", state: "IL" },
  { name: "Atlanta", state: "GA" },
  { name: "Miami", state: "FL" },
  { name: "Phoenix", state: "AZ" },
  { name: "Denver", state: "CO" },
  { name: "Los Angeles", state: "CA" },
  { name: "New York", state: "NY" },
  { name: "Seattle", state: "WA" },
];

export const CityHubSearchBox = React.memo(function CityHubSearchBox({
  currentCityName,
  currentCityState,
  allCities,
  onSelectCity,
  onAddCustomCity,
  onNotify,
}: CityHubSearchBoxProps) {
  const [searchInput, setSearchInput] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [zipOnlyMode, setZipOnlyMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Active city info lookup with state awareness
  const activeCity = useMemo(() => {
    if (currentCityState) {
      const matchWithState = allCities.find(
        (c) =>
          c.name.toLowerCase() === currentCityName.toLowerCase() &&
          c.state.toLowerCase() === currentCityState.toLowerCase()
      );
      if (matchWithState) return matchWithState;
    }

    const matches = allCities.filter((c) => c.name.toLowerCase() === currentCityName.toLowerCase());
    if (matches.length > 0) {
      // Prefer Central Time (IL, TX, etc.)
      const ct = matches.find((c) => ["IL", "TX", "MO", "TN", "OK", "WI", "KS"].includes(c.state));
      return ct || matches[0];
    }
    return allCities[0];
  }, [allCities, currentCityName, currentCityState]);

  // Instant fuzzy filter matching city name, state, or ZIP with relevance scoring
  const filteredCities = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) {
      // Default top 20 cities ranked by population
      return [...allCities]
        .sort((a, b) => (b.population || 0) - (a.population || 0))
        .slice(0, 20);
    }

    const resolvedStateAbbr = STATE_TO_ABBR[q] || (q.length === 2 ? q.toUpperCase() : null);
    const cleaned = q.replace(/,/g, " ").replace(/\s+/g, " ").trim();
    const tokens = cleaned.split(" ").filter(Boolean);

    const scored: { city: CityData; score: number }[] = [];

    for (const city of allCities) {
      const cityLower = city.name.toLowerCase();
      const stateLower = city.state.toLowerCase();
      const stateFull = (STATE_NAMES[city.state] || "").toLowerCase();
      const zipLower = city.zipCode.toLowerCase();
      const addZips = city.additionalZips || [];
      const isCentralTime = ["IL", "TX", "MO", "TN", "OK", "KS", "WI"].includes(city.state);
      const pop = city.population || 50000;
      const popWeight = Math.min(100, Math.log10(pop) * 15) + (isCentralTime ? 30 : 0);

      let score = 0;

      // Direct ZIP matches (primary or additional zips like 62301 or 62305 for Quincy)
      if (zipLower === q || addZips.includes(q)) {
        score += 1500;
      } else if (zipLower.startsWith(q) || addZips.some((z) => z.startsWith(q))) {
        score += 850;
      }

      if (!zipOnlyMode) {
        if (cityLower === q) {
          score += 950;
          if (isCentralTime) score += 60;
        } else if (cityLower.startsWith(q)) {
          score += 650;
          if (isCentralTime) score += 30;
        } else if (cityLower.includes(q)) {
          score += 400;
        }

        if (resolvedStateAbbr && city.state.toUpperCase() === resolvedStateAbbr) {
          score += 350;
        } else if (stateFull.includes(q)) {
          score += 250;
        }

        // Multi-token match (e.g., "Quincy IL", "Austin TX", "Portland OR")
        if (tokens.length > 1) {
          const matchesAll = tokens.every(
            (t) =>
              cityLower.includes(t) ||
              stateLower === t ||
              stateFull.includes(t) ||
              zipLower.includes(t) ||
              addZips.some((z) => z.includes(t))
          );
          if (matchesAll) {
            score += 900;
          }
        }
      }

      if (score > 0) {
        scored.push({ city, score: score + popWeight });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 25).map((s) => s.city);
  }, [allCities, searchInput, zipOnlyMode]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (cityName: string, state?: string) => {
    const matched = state
      ? allCities.find((c) => c.name.toLowerCase() === cityName.toLowerCase() && c.state.toUpperCase() === state.toUpperCase())
      : allCities.find((c) => c.name.toLowerCase() === cityName.toLowerCase());
    const finalState = state || matched?.state || "";
    onSelectCity(cityName, finalState);
    setSearchInput("");
    setIsOpen(false);
    onNotify(`📍 Hub center adjusted to ${cityName}${finalState ? `, ${finalState}` : ""}! Distances updated.`);
  };

  const handleAddCustom = () => {
    const query = searchInput.trim();
    if (!query) return;

    // Check if input is a 5-digit ZIP code
    if (/^\d{5}$/.test(query)) {
      const matchByZip = allCities.find(
        (c) => c.zipCode === query || c.additionalZips?.includes(query)
      );
      if (matchByZip) {
        handleSelect(matchByZip.name, matchByZip.state);
        return;
      }
    }

    const parts = query.split(",");
    const cityNameInput = parts[0].trim();
    const stateNameInput = parts[1] ? parts[1].trim().toUpperCase() : "IL";

    // Check if it already matches existing city by name or zip
    const existing = allCities.find(
      (c) =>
        (c.name.toLowerCase() === cityNameInput.toLowerCase() &&
          (!parts[1] || c.state.toUpperCase() === stateNameInput)) ||
        c.zipCode === query ||
        c.additionalZips?.includes(query)
    );

    if (existing) {
      handleSelect(existing.name, existing.state);
      return;
    }

    const formattedName =
      cityNameInput.charAt(0).toUpperCase() + cityNameInput.slice(1);
    const newCity: CityData = {
      name: formattedName,
      state: stateNameInput,
      zipCode: Math.floor(10000 + Math.random() * 90000).toString(),
      lat: 39.9356 + (Math.random() - 0.5) * 1.5,
      lng: -91.4099 + (Math.random() - 0.5) * 1.5,
    };

    onAddCustomCity(newCity);
    setSearchInput("");
    setIsOpen(false);
    onNotify(`✨ New location "${formattedName}, ${stateNameInput}" added! Hub centered.`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      setHighlightedIndex((prev) =>
        prev < filteredCities.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredCities.length) {
        handleSelect(filteredCities[highlightedIndex].name, filteredCities[highlightedIndex].state);
      } else if (filteredCities.length === 1) {
        handleSelect(filteredCities[0].name, filteredCities[0].state);
      } else if (searchInput.trim()) {
        handleAddCustom();
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const isCentralTime = activeCity
    ? ["TX", "IL", "MO", "MN", "TN", "OK", "KS", "WI"].includes(activeCity.state)
    : false;

  return (
    <div className="space-y-2 md:col-span-1" ref={containerRef}>
      {/* Label and Active Center Header */}
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
          Active City Hub
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setZipOnlyMode((prev) => !prev);
              setTimeout(() => inputRef.current?.focus(), 50);
            }}
            className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border transition cursor-pointer flex items-center gap-1 ${
              zipOnlyMode
                ? "bg-amber-600 text-white border-amber-600 shadow-2xs"
                : "bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-250"
            }`}
            title="Toggle Search by ZIP code"
            id="toggle-zip-search-mode-btn"
          >
            <Hash className="w-2.5 h-2.5" />
            <span>{zipOnlyMode ? "ZIP Mode Active" : "Search by ZIP"}</span>
          </button>
          <span
            className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 font-extrabold px-2 py-0.5 rounded-full"
            title="Preferred coverage in Central Time Zone"
          >
            {isCentralTime ? "⭐ Central Time (CT)" : "⭐ Active Zone"}
          </span>
        </div>
      </div>

      {/* Active City Pill Banner */}
      <div className="flex items-center justify-between bg-amber-50/70 border border-amber-200/80 rounded-xl px-3 py-1.5 text-xs">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="font-extrabold text-amber-950 truncate">
            {activeCity ? `${activeCity.name}, ${activeCity.state}` : currentCityName}
          </span>
          {activeCity?.zipCode && (
            <span className="text-[10px] font-mono text-amber-700 bg-amber-100/80 px-1.5 py-0.2 rounded border border-amber-200 shrink-0">
              ZIP {activeCity.zipCode}
              {activeCity.additionalZips && activeCity.additionalZips.length > 0 && ` & ${activeCity.additionalZips.join(", ")}`}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
            setTimeout(() => inputRef.current?.focus(), 50);
          }}
          className="text-[11px] font-black text-amber-800 hover:text-amber-950 flex items-center gap-0.5 cursor-pointer shrink-0 ml-1.5"
          id="toggle-city-search-btn"
        >
          <span>Change</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* Instant Interactive City Search Input with 0-Lag Local State */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            placeholder={
              zipOnlyMode
                ? "Enter 5-digit ZIP code (e.g. 62301, 62305, 78701)..."
                : "Search city, state or ZIP (e.g. Quincy, 62301, 62305, Austin)..."
            }
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setIsOpen(true);
              setHighlightedIndex(0);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 hover:border-amber-400 focus:border-amber-500 rounded-xl pl-9 pr-24 py-2 text-xs font-medium text-zinc-900 focus:outline-hidden transition shadow-2xs placeholder:text-zinc-400"
            id="custom-city-blank-search-bar"
            autoComplete="off"
          />

          <div className="absolute right-1.5 flex items-center gap-1">
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setHighlightedIndex(-1);
                  inputRef.current?.focus();
                }}
                className="p-1 text-zinc-400 hover:text-zinc-700 rounded-md text-xs cursor-pointer"
                title="Clear input"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <VoiceInputButton
              onTranscript={(spoken) => {
                if (!spoken.trim()) return;
                setSearchInput(spoken.trim());
                setIsOpen(true);
                setHighlightedIndex(0);
              }}
              size="xs"
              title="Speak city or ZIP code"
            />

            <button
              type="button"
              onClick={handleAddCustom}
              disabled={!searchInput.trim()}
              className="bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-lg transition cursor-pointer shadow-3xs"
            >
              Go
            </button>
          </div>
        </div>

        {/* Live Autocomplete Suggestions Overlay */}
        {isOpen && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-zinc-200 rounded-2xl shadow-xl z-40 overflow-hidden max-h-72 overflow-y-auto divide-y divide-zinc-100">
            <div className="bg-zinc-50 px-3 py-1.5 text-[10px] font-black text-zinc-400 uppercase tracking-wider flex items-center justify-between">
              <span>
                {searchInput.trim()
                  ? `Matching Locations (${filteredCities.length})`
                  : "Indexed Hubs (Top Cities & ZIP Codes)"}
              </span>
              <span className="text-[9px] text-zinc-400 font-normal">Press Enter to select</span>
            </div>

            {filteredCities.length > 0 ? (
              filteredCities.map((city, idx) => {
                const isSelected =
                  city.name.toLowerCase() === currentCityName.toLowerCase() &&
                  (!currentCityState || city.state.toLowerCase() === currentCityState.toLowerCase());
                const isHighlighted = idx === highlightedIndex;
                const isCentral = ["TX", "IL", "MO", "MN", "TN", "OK", "KS", "WI"].includes(city.state);
                const qClean = searchInput.trim();
                const isZipMatch =
                  qClean && (city.zipCode.startsWith(qClean) || city.additionalZips?.some((z) => z.startsWith(qClean)));

                return (
                  <button
                    key={`${city.state}-${city.name}-${city.zipCode}`}
                    type="button"
                    onClick={() => handleSelect(city.name, city.state)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between transition cursor-pointer text-xs ${
                      isHighlighted
                        ? "bg-amber-50 text-amber-950"
                        : isSelected
                        ? "bg-amber-100/50 text-amber-950 font-bold"
                        : "hover:bg-zinc-50 text-zinc-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-amber-600" : "text-zinc-400"}`} />
                      <span className="font-semibold">{city.name}, {city.state}</span>
                      <span className="text-[10px] font-mono text-zinc-600 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                        {city.zipCode}
                        {city.additionalZips && city.additionalZips.length > 0 && ` / ${city.additionalZips.join(", ")}`}
                      </span>
                      {isZipMatch && (
                        <span className="text-[9px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 rounded font-bold">
                          ZIP Match
                        </span>
                      )}
                      {isCentral && (
                        <span className="text-[9px] text-amber-800 bg-amber-50 border border-amber-200 px-1 rounded hidden sm:inline">
                          Central (CT)
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center space-y-2">
                <p className="text-xs text-zinc-500">
                  No predefined metro or ZIP found for "{searchInput}"
                </p>
                <button
                  type="button"
                  onClick={handleAddCustom}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Center coordinates on "{searchInput.trim()}"</span>
                </button>
              </div>
            )}

            {/* Quick action to add custom city if search query is entered and doesn't exactly match */}
            {searchInput.trim() &&
              filteredCities.length > 0 &&
              !filteredCities.some((c) => c.name.toLowerCase() === searchInput.trim().toLowerCase()) && (
                <div className="p-2 bg-amber-50/50 border-t border-amber-100">
                  <button
                    type="button"
                    onClick={handleAddCustom}
                    className="w-full text-left text-xs text-amber-900 hover:text-amber-950 font-bold px-2 py-1.5 rounded-lg hover:bg-amber-100/80 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Or center custom coordinates on "{searchInput.trim()}"</span>
                  </button>
                </div>
              )}
          </div>
        )}
      </div>

      {/* Quick 1-Tap Popular City & Hometown Pills */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 pt-0.5 scrollbar-none">
        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider shrink-0 mr-1">
          Quick:
        </span>
        {POPULAR_HUBS.map((hub) => {
          const isSelected =
            hub.name.toLowerCase() === currentCityName.toLowerCase() &&
            (!currentCityState || hub.state.toLowerCase() === currentCityState.toLowerCase());
          const isHometown = hub.name === "Quincy" && hub.state === "IL";

          return (
            <button
              key={`${hub.state}-${hub.name}`}
              type="button"
              onClick={() => handleSelect(hub.name, hub.state)}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition cursor-pointer border flex items-center gap-1 ${
                isSelected
                  ? "bg-amber-600 text-white border-amber-600 shadow-2xs font-black"
                  : isHometown
                  ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300 font-extrabold"
                  : "bg-white hover:bg-amber-50 text-zinc-700 hover:text-zinc-900 border-zinc-200"
              }`}
              title={isHometown ? "Hometown Hub: Quincy, Illinois (ZIP 62301 & 62305)" : undefined}
            >
              {isHometown && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />}
              <span>{hub.name}, {hub.state}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

export default CityHubSearchBox;
