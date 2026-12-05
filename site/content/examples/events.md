# Events

The `events` option takes `onFilter`, `onSort`, `onNext`, `onPrevious` and `onGetPage`, as in v1.

## Notes

Callbacks run synchronously, right after the reducer produced the new state, so `onSort` sees the sort that is now in effect. They are for side effects. They cannot change the state. Compared with v1, `onNext` and `onPrevious` also receive the new page number.
