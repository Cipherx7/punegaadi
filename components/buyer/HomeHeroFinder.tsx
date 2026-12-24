'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import heroLotImage from '@/src/assets/images/pune_home_hero_lot_1795849905365.jpg';
import {
  buildBrowseHref,
  type BudgetPreset,
} from '@/lib/browse-filters';
import type { CarBodyType } from '@/lib/car-validation';
import type { HomeInventorySuggestion } from '@/lib/browse-queries';

const questions = [
  { lang: 'mr', text: 'कोणती गाडी हवी तुम्हाला?' },
  { lang: 'en', text: 'Which car do you want?' },
  { lang: 'hi', text: 'आपको कौन सी गाड़ी चाहिए?' },
];

function HeroQuestion() {
  const [question, setQuestion] = useState(questions[0]);

  useEffect(() => {
    if (!Intl.Segmenter) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const letters = questions.map(({ lang, text }) =>
      Array.from(new Intl.Segmenter(lang).segment(text), part => part.segment)
    );
    let timer: number;

    function restart() {
      window.clearTimeout(timer);
      setQuestion(questions[0]);
      if (motion.matches) return;
      let index = 0;
      let length = letters[0].length;
      let deleting = true;

      function tick() {
        length += deleting ? -1 : 1;
        if (length === 0) {
          index = (index + 1) % questions.length;
          deleting = false;
        }
        const full = length === letters[index].length;
        if (full) deleting = true;
        setQuestion({ lang: questions[index].lang, text: letters[index].slice(0, length).join('') });
        timer = window.setTimeout(tick, full ? 2600 : deleting ? 50 : 95);
      }
      timer = window.setTimeout(tick, 2600);
    }

    restart();
    motion.addEventListener('change', restart);
    return () => {
      window.clearTimeout(timer);
      motion.removeEventListener('change', restart);
    };
  }, []);

  return (
    <span className="grid items-center">
      <span className="sr-only" lang="mr">{questions[0].text}</span>
      {questions.map(({ lang, text }) => (
        <span key={lang} lang={lang} aria-hidden="true" className="invisible col-start-1 row-start-1">{text}</span>
      ))}
      <span lang={question.lang} aria-hidden="true" className="col-start-1 row-start-1">{question.text}</span>
    </span>
  );
}

const HERO_BUDGET_OPTIONS: ReadonlyArray<{
  id: '' | BudgetPreset['id'];
  label: string;
}> = [
  { id: '', label: 'Any budget' },
  { id: 'under-3', label: 'Under ₹3L' },
  { id: '3-6', label: '₹3–6L' },
  { id: '6-10', label: '₹6–10L' },
  { id: '10-20', label: '₹10–20L' },
  { id: '20-plus', label: '₹20L+' },
];

const HERO_BODY_OPTIONS: ReadonlyArray<{
  value: '' | CarBodyType;
  label: string;
}> = [
  { value: '', label: 'Any type' },
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'muv', label: 'MUV' },
];

export function HomeHeroFinder({
  suggestions,
}: {
  suggestions: HomeInventorySuggestion[];
}) {
  const router = useRouter();

  const [budget, setBudget] = useState<'' | BudgetPreset['id']>('');
  const [bodyType, setBodyType] = useState<'' | CarBodyType>('');
  const [searchText, setSearchText] = useState('');
  const [selectedSuggestion, setSelectedSuggestion] =
    useState<HomeInventorySuggestion | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const filteredSuggestions = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return suggestions.slice(0, 6);
    return suggestions
      .filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.make.toLowerCase().includes(query) ||
          item.model.toLowerCase().includes(query)
      )
      .slice(0, 6);
  }, [suggestions, searchText]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchText.trim();

    if (
      selectedSuggestion &&
      selectedSuggestion.label.toLowerCase() === trimmed.toLowerCase()
    ) {
      router.push(
        buildBrowseHref({
          budget,
          body: bodyType,
          make: selectedSuggestion.make,
          model: selectedSuggestion.model,
        })
      );
      return;
    }

    if (trimmed) {
      const exact = suggestions.find(
        (s) =>
          s.label.toLowerCase() === trimmed.toLowerCase() ||
          s.model.toLowerCase() === trimmed.toLowerCase()
      );
      if (exact) {
        router.push(
          buildBrowseHref({
            budget,
            body: bodyType,
            make: exact.make,
            model: exact.model,
          })
        );
        return;
      }
    }

    router.push(
      buildBrowseHref({
        budget,
        body: bodyType,
        q: trimmed,
      })
    );
  }

  return (
    <section
      aria-labelledby="home-hero-heading"
      className="relative w-full overflow-hidden bg-[#D4CDC1] dark:bg-[#09090B]"
    >
      {/* Full-bleed sunlit Pune car avenue backdrop positioned above the floating finder card */}
      <div className="absolute inset-x-0 top-0 h-[78%] sm:h-[82%] bg-gradient-to-b from-[#B9DDF4] via-[#E5DFD2] to-[#D4CDC1] dark:from-zinc-950 dark:via-zinc-900 dark:to-[#09090B]">
        <Image
          src={heroLotImage}
          alt="Sunlit rows of used cars parked along a tree-lined Pune street"
          fill
          priority
          fetchPriority="high"
          quality={75}
          sizes="100vw"
          referrerPolicy="no-referrer"
          className="object-cover object-center dark:brightness-[0.68] dark:contrast-110 transition-[filter] duration-300"
        />
        {/* Soft sky readability veil at top + seamless dissolve into lower pavement */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-sky-100/35 via-transparent 55% to-[#D4CDC1] dark:from-zinc-950/75 dark:via-zinc-950/35 dark:to-[#09090B]"
        />
      </div>

      {/* Foreground content */}
      <div className="relative z-10 max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 lg:pt-14 pb-10 sm:pb-14">
        <div className="text-center max-w-3xl mx-auto">
          <h1
            id="home-hero-heading"
            className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.15] text-balance [text-shadow:0_2px_18px_rgba(255,255,255,0.85)] dark:[text-shadow:0_2px_20px_rgba(0,0,0,0.85)]"
          >
            <HeroQuestion />
          </h1>
          <p className="mt-2.5 sm:mt-3 text-base sm:text-xl font-medium text-zinc-900 dark:text-zinc-100 leading-snug text-balance [text-shadow:0_1px_12px_rgba(255,255,255,0.9)] dark:[text-shadow:0_1px_14px_rgba(0,0,0,0.85)]">
            Check live car availability before visiting a dealer in Pune.
          </p>
        </div>

        {/* Open visual stage so both sunlit rows of cars stay prominently visible above the card */}
        <div
          aria-hidden="true"
          className="h-36 sm:h-52 lg:h-64"
        />

        {/* Floating finder card */}
        <form
          onSubmit={handleSubmit}
          data-testid="home-finder-card"
          className="rounded-2xl bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-[0_22px_48px_-14px_rgba(24,24,27,0.22)] dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.65)] border border-stone-200/90 dark:border-zinc-800"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1.52fr_1fr] gap-6 lg:gap-8 items-start">
            {/* Left column: Budget & Car type chips */}
            <div className="space-y-5">
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Your budget
                </legend>
                <div className="flex flex-wrap gap-2">
                  {HERO_BUDGET_OPTIONS.map((option) => {
                    const active = budget === option.id;
                    return (
                      <button
                        key={option.id || 'any'}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBudget(option.id)}
                        className={`min-h-[42px] px-3.5 py-1.5 rounded-full border text-sm font-medium transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-zinc-100 ${
                          active
                            ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                            : 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-500 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Car type
                </legend>
                <div className="flex flex-wrap gap-2">
                  {HERO_BODY_OPTIONS.map((option) => {
                    const active = bodyType === option.value;
                    return (
                      <button
                        key={option.value || 'any'}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBodyType(option.value)}
                        className={`min-h-[42px] px-4 py-1.5 rounded-full border text-sm font-medium transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-zinc-100 ${
                          active
                            ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                            : 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-500 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {/* Right column: Make/model input + primary terracotta CTA + Skip link */}
            <div className="space-y-3.5">
              <div className="relative space-y-2">
                <label
                  htmlFor="home-make-model-input"
                  className="block text-sm font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Make or model{' '}
                  <span className="font-normal text-zinc-500 dark:text-zinc-400">
                    (optional)
                  </span>
                </label>

                <input
                  id="home-make-model-input"
                  type="text"
                  autoComplete="off"
                  value={searchText}
                  onFocus={() => setDropdownOpen(true)}
                  onBlur={() => {
                    setTimeout(() => setDropdownOpen(false), 150);
                  }}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setSelectedSuggestion(null);
                    setDropdownOpen(true);
                  }}
                  placeholder="For example Swift or Creta"
                  className="h-12 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 text-sm sm:text-base text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:border-zinc-950 dark:focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/10 dark:focus:ring-zinc-100/10"
                />

                {dropdownOpen && filteredSuggestions.length > 0 && (
                  <ul
                    role="listbox"
                    data-testid="home-autocomplete-list"
                    className="absolute z-20 left-0 right-0 top-full mt-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800"
                  >
                    {filteredSuggestions.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchText(item.label);
                            setSelectedSuggestion(item);
                            setDropdownOpen(false);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between gap-2 text-left text-sm text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        >
                          <span className="font-medium truncate">
                            {item.label}
                          </span>
                          <span className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums shrink-0">
                            {item.count} {item.count === 1 ? 'car' : 'cars'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <button
                type="submit"
                data-testid="home-continue-submit"
                className="h-12 w-full inline-flex items-center justify-center rounded-xl bg-[#C6351E] hover:bg-[#AA2B17] active:scale-[0.99] text-white text-base font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6351E]"
              >
                Continue to cars
              </button>

              <div className="text-center pt-0.5">
                <Link
                  href="/cars"
                  data-testid="home-skip-all-cars"
                  className="inline-flex items-center justify-center min-h-[36px] px-2 text-sm font-medium text-blue-700 dark:text-sky-400 underline underline-offset-4 hover:text-blue-900 dark:hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 rounded-sm"
                >
                  Skip, show me all cars
                </Link>
              </div>
            </div>
          </div>

          <p className="mt-5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            No account needed. You can change these any time.
          </p>
        </form>
      </div>
    </section>
  );
}
