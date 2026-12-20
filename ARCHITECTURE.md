# How sorting works

Start with [SortableList.svelte](src/lib/components/SortableList.svelte). Each root creates its own tracking, lifecycle, pointer and keyboard handlers. It binds the handlers to the list, renders the live region and disposes the handlers on destruction. The consumer owns the array and updates it in response to callbacks.

## Follow a drag

1. [Pointer input](src/lib/core/interactions/pointer.ts) checks handles, interactive children, pointer identity and activation delay. [Keyboard input](src/lib/core/interactions/keyboard.ts) handles Space and Escape, forwards keys after a cross-list move and updates announcements. [Navigation](src/lib/core/interactions/navigation.ts) maps arrow keys, Home and End to focus or target changes.
2. [The lifecycle](src/lib/core/drag/lifecycle.ts) measures the initial item positions and starts tracking scroll. After Svelte updates the DOM, it marks the drag as starting, registers the source with the optional cross-list module and emits `ondragstart`.
3. [Tracking](src/lib/core/drag/tracking.svelte.ts) combines pointer and scroll updates. A scroll can change the target under a stationary pointer. Only pointer movement emits `ondrag` on this path. Keyboard moves emit it after the target renders, so an empty peer can provide its placeholder.
4. [Item](src/lib/core/positioning/item.svelte.ts) and [placeholder](src/lib/core/positioning/placeholder.svelte.ts) positioning read the same reactive state. They share [transform calculations](src/lib/core/positioning/transforms.ts). Only the dragged item should subscribe to pointer coordinates. Keep layout reads out of per-item pointer updates.
5. On release or cancellation, the lifecycle stops tracking movement and emits `ondrop`. Animated pointer drops paint an initial transform before animating it to zero. A new interaction can interrupt the transition and finish the pending drop immediately.
6. The lifecycle captures the [event payload](src/lib/core/drag/events.ts) before releasing peer state, returns to idle and emits `ondragend`. It waits for the consumer's render before restoring focus. Cancellation follows the same callback sequence with `isCanceled` set.

## State and scope

- [Context](src/lib/states/context.ts) connects roots, items and nested lists. [Root state](src/lib/states/sortable-list.svelte.ts) holds the current [drag phase](src/lib/core/drag/phases.ts), DOM references and geometry. Timers and listeners stay with the handlers that create them.
- The [wrapping module](src/lib/modules/wrapping.svelte.ts) registers a separate preview for each root. On horizontal lists, it uses CSS order to let flexbox position the placeholder and neighbors. Each target change refreshes the collision rectangles before animating from the previous positions. The root owns the effect lifetime, so ending a drag or destroying the root restores the original order and cancels animations.
- [Cross-list targeting](src/lib/modules/cross-list.svelte.ts) selects eligible peers in a group. The [shared registry](src/lib/modules/registry.svelte.ts) tracks membership, the current source and target, and cached peer measurements. On a transfer, the crossing item skips its default transitions until the next frame.
- [Public exports](src/lib/index.ts) and [optional modules](src/lib/modules/index.ts) are package entry points. Internal helpers under `core` are private.

## Verification

Run `pnpm check`, `pnpm lint` and `pnpm test`. Playwright serves a production build and exercises desktop and mobile Chromium. The [lifecycle tests](src/routes/benchmarking/lifecycle.e2e.ts) check callback order and focus with and without transitions. For changes to positioning or tracking, compare the [benchmarks](benchmarking/README.md) on the same machine and browser.
