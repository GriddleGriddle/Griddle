# Third-party notices

No third-party source code has been copied or adapted into this repository. No license text beyond the dependencies declared in `package.json` and their own licenses is required.

## Design references (ideas only, no code)

The memoized row-model pipeline (`selectorDeps`, `src/compose.ts`) and the choice to window rows with a dependency-checked, overscanned range follow ideas from:

- TanStack Table, https://github.com/TanStack/table, MIT, Copyright (c) 2016 Tanner Linsley. Read at commit `6d48b56fa6391526b9e38214e13b46e90d5e9501`.
- TanStack Virtual, https://github.com/TanStack/virtual, MIT, Copyright (c) 2021-present Tanner Linsley. Read at commit `35112b84bb857917925c47486ecc294a43f185aa`.

These ideas were reimplemented from scratch with a different structure and API. No TanStack code was copied or adapted, so the MIT license text is not reproduced here. If code from either project (or any other) is adapted later, add before committing it: the full MIT license text of that project with its copyright line, the files in this repo that contain the adapted code, and a link to the source file at the exact commit used.

## Dependencies

Virtual scrolling uses `VirtualList` from `effect/ui/kit`, part of the `effect` package (MIT), declared in `package.json`.

The original Griddle v1 source lives on the `v1` branch and keeps its own license (MIT, same as this repository).
