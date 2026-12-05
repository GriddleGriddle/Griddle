# Sorting, filtering and paging

Initial sort, page size and filter come from `config`.

## Notes

Sorting keeps the current page, like v1. Filtering resets to page 1. Sorting uses a stable multi-column sort with natural string order, dates, and nulls last. The filter matches any filterable column, case-insensitively.
