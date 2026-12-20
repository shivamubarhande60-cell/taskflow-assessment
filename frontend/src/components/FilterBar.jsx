import React from 'react';

export default function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  sortValue,
  sortOptions = [],
  onSortChange,
}) {
  return (
    <div className="toolbar">
      <input
        type="search"
        className="input toolbar-search"
        placeholder={searchPlaceholder}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      {filters.map((filter) => (
        <select
          key={filter.label}
          className="select"
          value={filter.value}
          aria-label={filter.label}
          onChange={(e) => filter.onChange(e.target.value)}
        >
          {filter.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ))}
      {sortOptions.length > 0 && (
        <select
          className="select"
          value={sortValue}
          aria-label="Sort results"
          onChange={(e) => onSortChange(e.target.value)}
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
