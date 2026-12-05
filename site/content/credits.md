# Credits and archive

## Griddle v1

Griddle is MIT licensed, Copyright (c) 2014 DynamicTyped. The v2 work lives beside v1 in the same repository and does not change v1 source.

The v1 documentation is archived at [griddlegriddle.github.io/Griddle/docs](https://griddlegriddle.github.io/Griddle/docs/) (older v0: [v0-docs](https://griddlegriddle.github.io/v0-docs/)).

## TanStack prior art

The memoization and windowing ideas follow two MIT licensed projects:

- [TanStack Table](https://github.com/TanStack/table), Copyright (c) 2016 Tanner Linsley (read at commit `6d48b56`). Idea used: row-model stages that recompute only when their inputs change identity.
- [TanStack Virtual](https://github.com/TanStack/virtual), Copyright (c) 2021-present Tanner Linsley (read at commit `35112b8`). Idea used: a memo keyed on dependencies, and window math with overscan.

They were reimplemented for Griddle. **No TanStack code was copied and there is no TanStack dependency.** The full notices are in [`THIRD_PARTY_NOTICES.md`](https://github.com/GriddleGriddle/Griddle/blob/master/THIRD_PARTY_NOTICES.md).

## Effect UI

Built on [Effect](https://effect.website/) 4.2.0, which ships Effect UI as `effect/ui`. Virtual scrolling uses Effect UI's `VirtualList` from `effect/ui/kit`.

## Site design

The look of this site (palette, type roles, flat buttons, hairline borders) follows the native-surface docs. Its tokens are re-declared here and no code is shared. Fonts (Sora, Inter, JetBrains Mono) are self-hosted from Fontsource under the SIL Open Font License.
