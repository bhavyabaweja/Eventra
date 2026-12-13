import { useState, type FormEvent } from 'react';
import { CATEGORIES, CATEGORY_LABELS } from '../../api/types';
import { FILTER_NAMES } from './query';

interface EventFiltersProps {
  values: URLSearchParams;
  onSearch: (next: URLSearchParams) => void;
}

export function EventFilters({ values, onSearch }: EventFiltersProps) {
  // Small screens start with the essentials, so events stay near the top
  const [showAll, setShowAll] = useState(false);
  const extra = showAll ? '' : 'max-sm:hidden';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const name of FILTER_NAMES) {
      const value = (form.get(name) as string).trim();
      if (value) next.set(name, value);
    }
    onSearch(next);
  }

  const initial = (name: string) => values.get(name) ?? '';

  return (
    <form
      role="search"
      aria-label="Filter events"
      // Remounting on a new query keeps the inputs in step with the address bar
      key={values.toString()}
      onSubmit={submit}
      className="border-line grid grid-cols-2 gap-3 rounded-3xl border bg-white p-4 shadow-xl shadow-black/5 sm:p-5 md:grid-cols-4"
    >
      <label className="label col-span-2 md:col-span-1">
        Event name
        <input
          name="name"
          className="field"
          placeholder="Jazz, summit…"
          defaultValue={initial('name')}
        />
      </label>
      <label className={`label col-span-2 md:col-span-1 ${extra}`}>
        Venue
        <input
          name="venue"
          className="field"
          placeholder="Any venue"
          defaultValue={initial('venue')}
        />
      </label>
      <label className="label max-sm:col-span-2">
        Category
        <select name="category" className="field" defaultValue={initial('category')}>
          <option value="">All</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>
      </label>
      <label className={`label ${extra}`}>
        From
        <input name="from" type="date" className="field" defaultValue={initial('from')} />
      </label>
      <label className={`label ${extra}`}>
        To
        <input name="to" type="date" className="field" defaultValue={initial('to')} />
      </label>
      <label className={`label ${extra}`}>
        Min price (₹)
        <input
          name="minPrice"
          type="number"
          min="0"
          className="field"
          defaultValue={initial('minPrice')}
        />
      </label>
      <label className={`label ${extra}`}>
        Max price (₹)
        <input
          name="maxPrice"
          type="number"
          min="0"
          className="field"
          defaultValue={initial('maxPrice')}
        />
      </label>
      <button
        type="button"
        className="text-violet col-span-2 min-h-11 text-sm font-semibold sm:hidden"
        aria-expanded={showAll}
        onClick={() => setShowAll(!showAll)}
      >
        {showAll ? 'Fewer filters' : 'More filters'}
      </button>
      <div className="col-span-2 flex items-end gap-2 md:col-span-1">
        <button type="submit" className="btn-primary flex-1">
          Search
        </button>
        {values.size > 0 && (
          <button
            type="button"
            className="btn-outline"
            onClick={() => onSearch(new URLSearchParams())}
          >
            Clear filters
          </button>
        )}
      </div>
    </form>
  );
}
