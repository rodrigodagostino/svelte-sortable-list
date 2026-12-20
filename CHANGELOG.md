# CHANGELOG

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.2.0] (2026-12-20)

### Added

- Support wrapping with items of varying sizes.
- [BREAKING] Extract wrapping into opt-in `wrapping()` module.

### Performance

- Limit offscreen animations during keyboard dragging in wrapped lists.

## [3.1.0] (2026-12-19)

### Changed

- Share drag events, phase checks and transition logic.
- Extract pointer, keyboard and navigation handlers.
- Centralize the drag lifecycle and cleanup.
- Separate item and placeholder positioning from rendering.
- Separate list context and registry and group tests by behavior.

### Fixed

- Prevent scroll anchoring from shifting viewport during cross-list drops in Firefox.

### Test

- Cover drag callback order, interruption and cancellation

## [3.0.1] (2026-12-19)

### Changed

- [BREAKING] Rename `liveText` variable to `announcement`, and `.ssl-live-region` CSS class to `ssl-announcement` for clarity.

### Docs

- Remove width constraints from README preview image.
- Initialize demo page props before first render.
- Remove **“with”** prefix from demo routes and page titles.

## [3.0.0] (2026-12-08)

### Changed

- Migrate to SvelteKit 3.

### Docs

- Add v3 migration guide to README.
- Update README’s preview image.

## [3.0.0-next.9] (2026-12-02)

### Changed

- [BREAKING] Rename `dragState` values for clarity.
- Add fallback values to CSS custom properties.

### Docs

- Add default values to components and props documentation.
- Change version number position in layout menu.

## [3.0.0-next.8] (2026-11-22)

### Added

- Add opt-in modules contract.
- [BREAKING] Extract auto-scroll into opt-in `autoScroll()` module.
- [BREAKING] Extract cross-list into opt-in `crossList()` module.

### Test

- Add E2E coverage for opt-in auto-scroll and its options.

### Docs

- Document opt-in modules

## [3.0.0-next.7] (2026-11-15)

### Added

- Support nested lists.
- Add `grip-top-right` icon.
- Expose `SortableList.Icon` and `SortableList.IconProps`.

### Changed

- [BREAKING] Rename `SortableList.ItemHandle` to `SortableList.Handle`.
- [BREAKING] Rename `SortableList.ItemRemove` to `SortableList.Remover`.
- Rename `name` prop values for `SortableList.Icon`.

### Fixed

- Soften list height transition.
- Ensure `border-radius` of parent list outline in nested lists is always consistent.

### Docs

- Add **“Nested lists”** demo page.

## [3.0.0-next.6] (2026-10-19)

### Performance

- Subscribe only dragged item to pointer updates.
- Store target item on rect snapshot instead of querying it.
- Apply last pointer position in each drag frame.
- Avoid relying on `$effect` to start auto scroll loop.
- Reduce amount of times root rect is measured.
- Cache fixed-origin probe to avoid querying it every frame.
- Use `$state.raw` for root and item props.
- Stop compositing idle items and promote only active one.
- Gate item transitions from root instead of sibling selectors.
- Skip zero-valued layout declarations in `scaleFly` keyframes.
- Start pointer-drop timer directly instead of after another paint.
- Snapshot peer list geometry while hovering it.
- Recompute drag target once per frame.
- Flush keyboard drag state changes once per key press.
- Prevent forced reflow by passing node metrics to `scaleFly`.
- Prevent forced reflow by storing target and placeholder rects in `targetList`.
- Invert guards order in `shouldAutoScroll`.
- Avoid fixed-origin probe when no containing block is present.
- Avoid transitioning items out of visible range.
- Stop bystander lists from reacting to target changes.

### Changed

- Resolve unused export and circular dependency issues.
- Remove redundant CSS custom properties.
- Retrieve target item fields from single source.
- Avoid subscribing ungrouped lists to registry.
- Remove redundant `tick` in item `tabindex` effect.
- Combine repeated guards into variables.

### Fixed

- Avoid turning placeholder into scroll container while collapsing.
- Stop auto scrolling after list is destroyed mid-drag.
- Avoid blocking touch scroll over items that cannot be dragged.
- Keep peer item transitions in Firefox when leaving peer list.

### Test

- Add benchmarking harness and route.
- Add E2E coverage for touch scroll over items that cannot be dragged.
- Add E2E coverage for fixed-origin probe.
- Add E2E coverage for peer item transitions when leaving peer list.
- Add E2E coverage for skipped transitions on items out of visible range.

### Docs

- Note `text-shadow` cost of default theme on large lists.
- Rename `interactive-items` routes to `interactive-elements`.
- Add component documentation to `SortableListPlaceholder`.
- Fix scrollbar flickering in multi-column demo pages.
- Restore dialog absolute position in **“Inside custom dialog”** demo page.
- Remove unnecessary styles from **“Benchmarking”** demo page.
- Document `data-is-group-dragging` root attribute.

### Style

- Rename `Icon` component to `SortableListIcon`.

### Chores

- Remove duplicated state context type definitions.

## [3.0.0-next.5] (2026-09-09)

### Changed

- Display leaner property references through event types.
- Extract dragged rect offset calculation into utils.
- Extract `updateScrollOffset()` into utils.
- Extract scroll listener helpers into utils.
- Return item itself from `getItemSibling()` when no sibling matches.

### Fixed

- Prevent placeholder transition cutoff on quick keyboard cross-list drop.
- Prevent `data-is-source` and `data-is-target` conflict when multiple groups are present.
- Cancel pending delayed drag on pointer up.
- Prevent drop transitions cutoff on keyboard drop.
- Prevent counting other groups lists on cross-list keyboard navigation.
- Prevent accidental item deletion on canceled pointer drag.
- Prevent duplicate drops from stale pointer listeners.
- Cancel pending delayed drag on pointer cancel and capture loss.
- Position dragged item correctly inside transformed ancestors.
- Limit drop transition interruption to drag-starting keyboard input.
- Keep `SortableList.ItemRemove` label in sync with item position.
- Ignore Space `keydown` repeat to avoid lift/drop flicker.
- Safely handle ids with special characters passed to `querySelector`.
- Clear keyboard focus and cancel keyboard drag on pointer interaction.
- Ignore pointer events from pointers different from dragging pointer.
- Announce position in peer list when using `Home` and `End` keys.
- Retain focus on interactive element after drop.
- Prevent `SortableList.ItemRemove` from submitting enclosing forms.
- Release target list and announce cancelation of keyboard drag.
- Ensure complete cleanup when list is destroyed during drag.
- Keep target in sync during auto scroll inside containers taller than viewport.
- Prevent conflicts between `id`s and `name`s in placeholder content and dragged item content.
- Keep form field values inside placeholder content in sync with source.
- Leave unrelated drags untouched when list is destroyed.
- End pointer session when canceling with Escape key while list is focused.
- Stop scroll events from retargeting after dragged item is released.
- Skip locked and disabled peer lists on cross-list drag.
- Keep focus on dropped item after interrupting cross-list drop transition.
- Remove interactive elements from tab sequence when list or item gets disabled.
- Allow page scroll over handle-based lists on touch devices.
- Allow page scroll over locked and disabled lists on touch devices.
- Prevent page scroll when pressing Space on focused locked item.
- Suppress item transitions only on cross-list drops.
- Prevent second drag during `delay` window.
- Prevent second drag while another is active in different list.
- Keep focus inside list after removing item with pointer.
- Clear focus from interactive elements when pointer drag starts.
- Prevent drags from starting on editable regions and ARIA widgets.
- Allow focus to reach lists behind empty ones.
- Avoid re-creating fixed origin probe on every frame during drag.

### Test

- Improve **“With delay”** E2E tests.
- Add E2E coverage for lost pointer capture drop.
- Add E2E coverage for **“Multiple groups”** page.
- Add E2E coverage for interrupted pointer during drag delay.
- Add E2E coverage for dragging inside a transformed ancestor.
- Add E2E coverage for focusing inputs during drop transition.
- Add E2E coverage for remove button labels after sorting.
- Add E2E coverage for pointer interaction while item has keyboard focus.
- Add E2E coverage for ignoring second touch while pointer dragging.
- Add E2E coverage for announcements when using Home and End keys across lists.
- Add E2E coverage for `SortableList.ItemRemove` button type.
- Add E2E coverage for destroying list during drop transition.
- Add E2E coverage for auto scrolling containers taller than viewport.
- Add E2E coverage for interaction with radio buttons.
- Add E2E coverage for current form values inside placeholder.
- Add E2E coverage for canceling pointer drag with Escape key while list is focused.
- Add E2E coverage for drop target stability under scroll after release.
- Add E2E coverage for skipping locked and disabled lists during cross-list drags.
- Add E2E coverage for navigating from dropped item’s position mid-transition.
- Add E2E coverage for interactive elements `tabindex` when list is disabled while item is focused.
- Add E2E coverage for scrolling over locked and disabled lists on touch devices.
- Add E2E coverage for page scrolling when pressing Space on focused item.
- Add E2E coverage for multi-touch during `delay` window.
- Add E2E coverage for concurrent drags across lists.
- Add E2E coverage for focus entering item through interactive element.
- Add E2E coverage for pointer drag starting with interactive element focused.
- Add E2E coverage for pressing contenteditable region and ARIA widget.
- Add E2E coverage for skipping empty peer list when moving focus across lists with keyboard.
- Add E2E coverage for auto scrolling inside transformed ancestors.

### Docs

- Add **“Multiple groups”** demo page.
- Add radio group to **“Interactive items”** and **“Interactive items with handle”** demo pages.
- Add list mode selector to **“Multiple lists”** and **“Multiple groups”** demo pages.
- Correct outdated props, events, selectors and type comments.
- Update README to reflect latest changes.

## [3.0.0-next.4] (2026-08-28)

### BREAKING

- Add cross-list navigation to announcements.

### Changed

- Add cross-list navigation to `aria-description` attribute in `SortableList.Root` component.

### Fixed

- Add default `aria-label` attribute in `SortableList.ItemRemove` component.
- Add `aria-hidden` attribute in `Icon` component.
- Avoid pure color shift when attempting to remove on drop out.
- Remove placeholder out of tab order.
- Clear focused item when moving focus back to parent list.
- Clear live text on focus out of list.

### Test

- Update E2E tests to reflect the latest changes.

### Docs

- Update the demo pages to reflect the latest changes.
- Update the README to reflect the latest changes.

## [3.0.0-next.3] (2026-08-26)

### Added

- Detect peer list targets during drag.
- Add peer list reaction to cross-list keyboard drag.
- Target closest item when moving into and out of peer list.
- Add `data-is-source` attribute to `SortableList.Root`.
- Add cross-list navigation with arrow keys.

### Fixed

- Apply `SortableList.Item` transitions during keyboard navigation.
- Prevent placeholder from interfering with keyboard drag.
- Reassign `registry.targetList` instead of mutating it for empty peer lists.
- Correct `getId()` and `getIndex()` to return list id and index.
- Retain item focus after cross-list keyboard drop.
- Correct dragged item position on auto-scroll during keyboard drag.
- Ensure dragged item stays visible during keyboard drag over peer list.
- End peer placeholder transition on interrupted keyboard drop.
- End peer transitions on interrupted pointer drop.

### Docs

- Update the demo pages to reflect the latest changes.
- Generate data dynamically in **“Multiple lists”** demo page.
- Correct horizontal lists visual issues in **“Multiple lists”** demo page.
- Add the **“Auto scrolling multiple lists”** demo page.
- Add NPM link in demo pages layout.

### Test

- Update E2E tests to reflect the latest changes.
- Add new E2E test in the **“Multiple lists”** suite to cover latest changes.
- Add E2E tests for the **“Auto scrolling multiple lists”** page.

## [3.0.0-next.2] (2026-08-14)

### BREAKING

- Unify bounds/boundaries naming inconsistency.

### Added

- Register lists in a shared registry via `group` prop.
- Detect peer list targets during drag.
- Add peer list reaction to cross-list dragging.
- Apply cross-list item placement on drop.
- Fade placeholder out through base styles.
- Add and expose the `insertItem()` utility.
- Add the `data-is-target` attribute to the `<SortableList.Root>` component.

### Changed

- Simplify registry structure.
- Prevent grouped lists from omitting `id` or `index` props in `<SortableList.Root>`.

### Performance

- Skip redundant transform/opacity declarations in `scaleFly()`.

### Fixed

- Keep leading edge still during `scaleFly()` custom transition.
- Transition the dragged item back into place when a drag is canceled.
- Prevent an empty list from collapsing by adding a default `min-height`.
- Clear target list when dragging out of bounds with `canRemoveOnDropOut`.
- Place dragged item correctly when dropping in peer list.

### Test

- Update E2E tests to reflect the latest changes.
- Add E2E tests for the **“Multiple lists”** page.

### Docs

- Update the demo pages to reflect the latest changes.
- Add the **“Multiple lists”** demo page.
- Update the README to reflect the latest changes.

## [3.0.0-next.1] (2026-07-26)

### BREAKING

- Replace ghost with fixed-position dragged item and placeholder.

### Added

- Create `<SortableListPlaceholder>` component.

### Changed

- Split `getStyleTransform()` into per-drag-state functions.

### Fixed

- Allow overflow in `scaleFly()` transition.
- Allow interrupting drop transitions on drop remove.

### Test

- Align E2E tests with ghost replacement refactor.

### Docs

- Align demo pages with ghost replacement refactor.
- Avoid messing with dragged item fixed position in **“Inside custom dialog”** demo page.

[unreleased]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.2.0...HEAD
[3.2.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.1.0...v3.2.0
[3.1.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.1...v3.1.0
[3.0.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0...v3.0.1
[3.0.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.9...v3.0.0
[3.0.0-next.9]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.8...v3.0.0-next.9
[3.0.0-next.8]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.7...v3.0.0-next.8
[3.0.0-next.7]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.6...v3.0.0-next.7
[3.0.0-next.6]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.5...v3.0.0-next.6
[3.0.0-next.5]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.4...v3.0.0-next.5
[3.0.0-next.4]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.3...v3.0.0-next.4
[3.0.0-next.3]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.2...v3.0.0-next.3
[3.0.0-next.2]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v3.0.0-next.1...v3.0.0-next.2
[3.0.0-next.1]: https://github.com/rodrigodagostino/svelte-sortable-list/releases/tag/v3.0.0-next.1
