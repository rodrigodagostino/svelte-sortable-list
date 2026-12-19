<!--
@component
## <SortableList.Root>
Serves as the primary container. Provides the main structure, the drag-and-drop interactions and emits the available events.

### Props
- `ref`: reference to the list element (HTMLUListElement). `[$bindable]`
- `id`: unique identifier for the list. Required with the cross-list module. Otherwise defaults to `undefined`.
- `index`: position of the list in the group. Required with the cross-list module. Otherwise defaults to `undefined`.
- `gap`: separation between items (in pixels). Default: `12`.
- `direction`: orientation in which items will be arranged. Default: `vertical`.
- `delay`: time before the drag operation starts (in milliseconds). Can help prevent accidental dragging. Default: `0`.
- `transition`: controls the animation played when an item is dropped, translated, added and removed. Each omitted field uses its own default.
  - `duration`: time the transitions for the items (dropping, translation, addition, removal) take to complete (in milliseconds). Assign it a value of `0` to remove animations. Default: `320`.
  - `easing`: rate at which the item’s transition progresses over the duration. Accepts any value valid for the CSS `transition-timing-function` property. Currently it only affects the dragged item drop transition. Default: `cubic-bezier(0.2, 1, 0.1, 1)`.
- `hasWrapping`: if `true`, items can wrap onto multiple lines. Default: `false`.
- `hasLockedAxis`: if `true`, prevents the dragged item from moving away from the main axis. Default: `false`.
- `hasBounds`: if `true`, items will only be draggable inside the list limits. Default: `false`.
- `canClearOnDragOut`: if `true`, the target item will be cleared when the dragged item (by a pointing device) does not collide with any of the items in the list. Default: `false`.
- `canRemoveOnDropOut`: if `true`, items will be removed when dragged and dropped outside of the list bounds. Default: `false`.
- `isLocked`: if `true`, allows items to be focused, but prevents them from being dragged. Interactive elements inside will operate normally. When the list belongs to a `group`, it also stops receiving items from its peer lists. Default: `false`.
- `isDisabled`: if `true`, allows items to be focused, but prevents them from being dragged and dims their appearance. Interactive elements inside will be disabled. When the list belongs to a `group`, it also stops receiving items from its peer lists. Default: `false`.
- `modules`: opt-in features. Read once at mount. Default: no modules.
- `announcements`: announcements to be read out by the screen reader during drag and drop operations. Default: built-in drag and drop announcements.
- `children`: content to be rendered inside the list. Default: a message explaining how to add list items.
- `aria-description`: accessible description of the list. Default: generated keyboard instructions when `aria-describedby` is omitted.

### Events
- `onmounted`: the component is mounted.
- `ondragstart`: an item starts to be dragged by a pointer device or a keyboard.
- `ondrag`: a dragged item is moved around by a pointer device or a keyboard (fires once per animation frame while the pointer moves, and once per key press).
- `ondrop`: a dragged item is released by a pointer device or a keyboard.
- `ondragend`: a dragged item reaches its destination after being released.
- `ondestroyed`: the component is destroyed.

### Usage
```svelte
	<SortableList.Root ondrop={handleDrop} ondragend={handleDragEnd}>
		{#each items as item, index (item.id)}
			<SortableList.Item {...item} {index}>
				<div class="ssl-item-content">
					<span class="ssl-item-content__text">{item.text}</span>
				</div>
			</SortableList.Item>
		{/each}
	</SortableList.Root>
```
-->

<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import SortableListPlaceholder from '#lib/components/SortableListPlaceholder.svelte';
	import { setSortableListRootState, unsetSortableListRootState } from '#lib/states/index.js';
	import type {
		AutoScrollModule,
		CrossListModule,
		SortableListRootProps as RootProps,
	} from '#lib/types/index.js';
	import {
		afterPaint,
		announce,
		getDropAnimations,
		getFixedOrigin,
		getIndex,
		getItemRects,
		removeFixedOriginProbe,
		restoreFocus,
		getDefaultAriaDescription,
		getItems,
		getTextDirection,
	} from '#lib/utils/index.js';
	import { createTracking } from '#lib/core/drag/tracking.svelte.js';
	import { dragStartEvent, dropEvent } from '#lib/core/drag/events.js';
	import type { DropAction } from '#lib/core/drag/phases.js';
	import type { DragLifecycle } from '#lib/core/drag/lifecycle.js';
	import { createPointer } from '#lib/core/interactions/pointer.js';
	import { createKeyboard } from '#lib/core/interactions/keyboard.js';

	let {
		ref = $bindable(null),
		id = undefined,
		index = undefined,
		gap = 12,
		direction = 'vertical',
		delay = 0,
		transition = undefined,
		hasWrapping = false,
		hasLockedAxis = false,
		hasBounds = false,
		canClearOnDragOut = false,
		canRemoveOnDropOut = false,
		isLocked = false,
		isDisabled = false,
		modules = undefined,
		announcements = undefined,
		onmounted,
		ondragstart,
		ondrag,
		ondrop,
		ondragend,
		ondestroyed,
		children,
		...restProps
	}: RootProps & { class?: string } = $props();

	const rootState = setSortableListRootState();

	const _transition = $derived({
		duration: 320,
		easing: 'cubic-bezier(0.2, 1, 0.1, 1)',
		...transition,
	});
	const _modules = untrack(() => modules) ?? [];
	const autoScroll = _modules.find((m): m is AutoScrollModule => m.kind === 'autoScroll');
	const crossList = _modules.find((m): m is CrossListModule => m.kind === 'crossList');
	rootState.crossList = crossList;
	const group = crossList?.group;
	const _announcements = $derived(announcements || announce);

	$effect.pre(() => {
		rootState.ref = ref;
		rootState.props = {
			id,
			index,
			gap,
			direction,
			delay,
			transition: _transition,
			hasWrapping,
			hasLockedAxis,
			hasBounds,
			canClearOnDragOut,
			canRemoveOnDropOut,
			isLocked,
			isDisabled,
			announcements: _announcements,
			onmounted,
			ondragstart,
			ondrag,
			ondrop,
			ondragend,
			ondestroyed,
		};
	});

	$effect.pre(() => {
		rootState.isSource = crossList?.sourceList?.state === rootState;
		rootState.isTarget = crossList?.targetList?.state === rootState;
	});

	const classes = $derived(['ssl-root', restProps.class]);

	let announcement = $state('');
	const tracking = createTracking(rootState, autoScroll);
	let isDestroyed = false;
	let isDropping = false;
	let releasePointer: (() => void) | undefined;
	let transitionTimeoutId: ReturnType<typeof setTimeout> | null = null;
	const drag: DragLifecycle = {
		start,
		drop: handlePointerAndKeyboardDrop,
		interrupt: interruptDropTransition,
		get destroyed() {
			return isDestroyed;
		},
	};
	const pointer = createPointer(rootState, drag, tracking);
	const handleKeyDown = createKeyboard(rootState, drag, tracking, pointer.cancel, (text) => {
		announcement = text;
	});

	const isNested = $derived(!!rootState.parentRoot);
	const hasNestedLists = $derived(rootState.childRoots.length > 0);
	const tabIndex = $derived(
		!isNested ||
			rootState.focusedItem ||
			rootState.parentRoot?.focusedItem === ref?.closest('.ssl-item')
			? 0
			: -1
	);

	onMount(() => {
		rootState.ref = ref;
		unregister = crossList?.register(rootState) ?? null;
		onmounted?.(null);
		rootState.isRTL = getTextDirection(ref!) === 'rtl';
		// Peer lists hand a key over to this list when interrupting a drop moved the focused item here.
		rootState.handleKeyDown = handleKeyDown;
	});

	let unregister: (() => void) | null = null;
	onDestroy(() => {
		pointer.destroy();
		isDestroyed = true;
		if (transitionTimeoutId) clearTimeout(transitionTimeoutId);
		tracking.stopFrames();
		tracking.stopListening();
		releasePointer?.();
		unregister?.();
		unsetSortableListRootState(rootState);
		ondestroyed?.(null);
	});

	async function start(device: 'pointer' | 'keyboard', item: HTMLLIElement, release?: () => void) {
		releasePointer = release;
		rootState.draggedItem = item;
		const index = getIndex(item);
		rootState.itemRects = getItemRects(rootState.ref!);
		rootState.fixedOrigin = getFixedOrigin(rootState.ref!);
		if (device === 'keyboard') tracking.resetOrigin();
		tracking.listen();

		await tick();
		if (isDestroyed) return;
		rootState.dragState = device === 'pointer' ? 'ptr-drag-starting' : 'kbd-drag-starting';
		crossList?.start(rootState, item);
		rootState.props.ondragstart?.(dragStartEvent(rootState, device, item, index));
	}

	async function handlePointerAndKeyboardDrop(element: HTMLElement, action: DropAction) {
		if (!rootState.draggedItem || isDropping) return;

		isDropping = true;
		tracking.stopFrames();

		if (action === 'ptr-drop') {
			if (!rootState.isWithinBounds && canRemoveOnDropOut) rootState.targetItem = null;
			await tick();
			rootState.dragState =
				!rootState.isWithinBounds && canRemoveOnDropOut
					? 'ptr-removing'
					: _transition.duration > 0
						? 'ptr-drop-starting'
						: 'ptr-dropping';
			if (rootState.dragState === 'ptr-drop-starting') {
				// Wait until the CSS transform in <SortableListItem> that
				// depends on `ptr-drop-starting` has been set before continuing.
				afterPaint(_transition.duration, async () => {
					await tick();
					rootState.dragState = 'ptr-dropping';
				});
			}
		} else if (action === 'ptr-cancel') {
			// Release the peer list so the dragged item returns to its list.
			if (crossList) crossList.targetList = null;
			await tick();
			rootState.targetItem = rootState.draggedItem;
			rootState.isWithinBounds = true;
			rootState.dragState = 'ptr-canceling';
		}

		if (action === 'kbd-drop') {
			await tick();
			rootState.dragState = 'kbd-dropping';
		} else if (action === 'kbd-cancel') {
			// Release the peer list so the dragged item returns to its list.
			if (crossList) crossList.targetList = null;
			await tick();
			rootState.targetItem = rootState.draggedItem;
			rootState.dragState = 'kbd-canceling';
		}

		const draggedIndex = getIndex(rootState.draggedItem);
		const targetIndex = rootState.targetItem ? getIndex(rootState.targetItem) : null;

		if (action === 'ptr-drop') {
			// Ensure finalizePointerAndKeyboardDrop() runs in the
			// same frame as the `ptr-dropping` state changes above.
			afterPaint(_transition.duration, () =>
				finalizePointerAndKeyboardDrop(element, action, draggedIndex, targetIndex)
			);
		} else {
			finalizePointerAndKeyboardDrop(element, action, draggedIndex, targetIndex);
		}
	}

	function finalizePointerAndKeyboardDrop(
		element: HTMLElement,
		action: DropAction,
		draggedIndex: number,
		targetIndex: number | null
	) {
		if (isDestroyed) return;

		ondrop?.(dropEvent(rootState, action, draggedIndex, targetIndex));

		const dropDuration = Math.max(
			_transition.duration,
			crossList?.targetList?.state.props.transition?.duration ?? 0
		);

		if (dropDuration > 0) {
			let isResolved = false;
			function finalizeDrop(shouldHandleDragEnd = true) {
				if (isResolved) return;

				isResolved = true;
				rootState.interruptDropTransition = null;
				if (transitionTimeoutId) {
					clearTimeout(transitionTimeoutId);
					transitionTimeoutId = null;
				}

				if (shouldHandleDragEnd) handlePointerAndKeyboardDragEnd(action);
			}

			rootState.interruptDropTransition = async () => {
				// Prevent the pending timeout from triggering `handlePointerAndKeyboardDragEnd()`,
				// then settle the drop right away.
				finalizeDrop(false);
				getDropAnimations(element, ref!, crossList).forEach((animation) => animation.finish());
				await handlePointerAndKeyboardDragEnd(action);
			};

			function startDropTimer() {
				if (isResolved) return;
				const TRANSITION_END_BUFFER = 32; // ~2 frames
				transitionTimeoutId = setTimeout(finalizeDrop, dropDuration + TRANSITION_END_BUFFER);
			}

			if (action === 'ptr-drop' && _transition.duration > 0) startDropTimer();
			else afterPaint(dropDuration, startDropTimer);
		} else {
			handlePointerAndKeyboardDragEnd(action);
		}
	}

	async function handlePointerAndKeyboardDragEnd(action: DropAction) {
		isDropping = false;

		if (isDestroyed || !rootState.draggedItem) return;

		tracking.stopListening();

		// Capture peer fields before releasing the cross-list target.
		const event = dropEvent(rootState, action);

		// Svelte does not retain focus when elements are moved (even when keyed), so we’ll store the
		// focused element inside the list before `ondragend` lets the consumer sort the items.
		// https://github.com/sveltejs/svelte/issues/3973
		const { activeElement } = document;
		const focusedElement = ref!.contains(activeElement) ? activeElement : null;

		// Return their transitions back to the items that shifted out of sight.
		rootState.visibleRange = null;
		crossList?.end(rootState, action.endsWith('cancel'));
		rootState.dragState = 'idle';
		removeFixedOriginProbe(ref!);

		ondragend?.(event);

		releasePointer?.();
		releasePointer = undefined;
		rootState.pointer = null;
		rootState.pointerOrigin = null;
		rootState.draggedItem = null;
		rootState.targetItem = null;
		rootState.itemRects = null;
		rootState.isWithinBounds = true;

		// Wait for the sorted items to be updated before restoring focus.
		await tick();
		restoreFocus(focusedElement, crossList?.crossingItemId ?? null);
	}

	// Interrupt any ongoing drop transition so the user can immediately start a new drag,
	// regardless of whether it’s finishing a pointer or a keyboard interaction.
	async function interruptDropTransition(e: PointerEvent | KeyboardEvent) {
		const droppingRootState = rootState.interruptDropTransition
			? rootState
			: crossList?.getPeerLists(rootState).find((peer) => peer.state.interruptDropTransition)
					?.state;
		if (!droppingRootState?.interruptDropTransition) return;

		e.preventDefault();
		// Wait for the interrupted drop to fully end: `ondragend` lets the consumer re-sort its items and
		// focus is restored on the moved item, so `getItemRects()` and `document.activeElement` are reliable.
		await droppingRootState.interruptDropTransition();
	}

	// `focusout` is preferred over `blur` since it detects the loss of focus
	// on the current element and it’s descendants too.
	async function handleFocusOut(e: FocusEvent) {
		const relatedTarget = e.relatedTarget as HTMLElement | null;
		if (relatedTarget?.closest('.ssl-root') !== rootState.ref || rootState.ref === relatedTarget) {
			await tick();
			const { activeElement } = document;
			if (activeElement !== rootState.ref && activeElement?.closest('.ssl-root') === rootState.ref)
				return;
			announcement = '';
		}
	}

	function handleContextMenu(e: MouseEvent) {
		if (rootState.dragState !== 'idle') {
			e.preventDefault();
		}
	}
</script>

<!-- The roving tabindex is the keyboard drag model, and it stays in place for `role="list"` too. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<ul
	bind:this={ref}
	{id}
	class={classes}
	style:--ssl-gap="{gap}px"
	style:--ssl-wrap={hasWrapping ? 'wrap' : 'nowrap'}
	style:--ssl-transition-duration="{_transition.duration}ms"
	style:--ssl-transition-easing={_transition.easing}
	data-list-id={id}
	data-list-index={index}
	data-drag-state={rootState.dragState}
	data-has-locked-axis={hasLockedAxis}
	data-has-bounds={hasBounds}
	data-can-clear-on-drag-out={canClearOnDragOut}
	data-can-remove-on-drop-out={canRemoveOnDropOut}
	data-is-group-dragging={crossList
		? group === crossList.sourceList?.group && crossList.sourceList?.state.dragState !== 'idle'
		: undefined}
	data-is-source={group ? rootState.isSource : undefined}
	data-is-target={group ? rootState.isTarget : undefined}
	data-is-nested={isNested}
	data-is-locked={isLocked}
	data-is-disabled={isDisabled}
	tabindex={tabIndex}
	role={hasNestedLists ? 'list' : 'listbox'}
	aria-orientation={direction}
	aria-disabled={isDisabled}
	aria-label={restProps['aria-label'] || undefined}
	aria-labelledby={restProps['aria-labelledby'] || undefined}
	aria-description={!restProps['aria-describedby']
		? restProps['aria-description'] || getDefaultAriaDescription(group, direction, hasNestedLists)
		: undefined}
	aria-describedby={restProps['aria-describedby'] || undefined}
	aria-activedescendant={!hasNestedLists && rootState.focusedItem
		? rootState.focusedItem.id
		: undefined}
	onpointerdown={pointer.handlePointerDown}
	onkeydown={handleKeyDown}
	onfocusout={handleFocusOut}
	oncontextmenu={handleContextMenu}
	onitemfocusout={(event) => {
		if (event.detail.item.closest('.ssl-root') !== ref) return;
		if (rootState.isKeyboardDrag) drag.drop(event.detail.item, 'kbd-cancel');
	}}
>
	{#if children}
		{@render children()}
		{#if rootState.isTarget && crossList?.sourceList?.draggedItemId}
			<SortableListPlaceholder
				id={crossList.sourceList.draggedItemId}
				index={getItems(ref).length ?? 0}
			/>
		{/if}
	{:else}
		<p>
			To display your list, put a few <code>&lt;SortableList.Item&gt;</code> inside your
			<code>&lt;SortableList.Root&gt;</code>.
		</p>
	{/if}
</ul>
<div class="ssl-announcement" aria-live="assertive" aria-atomic="true">{announcement}</div>

<style>
	.ssl-root,
	.ssl-root :global(*) {
		box-sizing: border-box;
	}

	.ssl-root {
		display: flex;
		flex-wrap: var(--ssl-wrap, nowrap);
		/* WCAG 2.5.5 minimum touch target size. */
		min-height: var(--ssl-min-height, 44px);
		padding-inline-start: 0;
		margin: calc(var(--ssl-gap, 12px) / 2 * -1);

		/* Prevent touch gestures during a pointer drag. */
		&[data-drag-state*='ptr'] {
			touch-action: none;
		}

		&[aria-orientation='vertical'] {
			flex-direction: column;

			&[data-can-remove-on-drop-out='true']
				> :global(.ssl-item[data-drag-state*='ptr'][data-is-within-bounds='false']) {
				margin: 0 calc(var(--ssl-gap, 12px) / 2);
			}
		}

		&[aria-orientation='horizontal'] {
			flex-direction: row;

			&[data-can-remove-on-drop-out='true'] > :global(.ssl-item[data-is-within-bounds='false']) {
				margin: calc(var(--ssl-gap, 12px) / 2) 0;
			}
		}
	}

	.ssl-announcement {
		position: absolute;
		left: 0px;
		top: 0px;
		clip: rect(0px, 0px, 0px, 0px);
		clip-path: inset(50%);
		overflow: hidden;
		white-space: nowrap;
		width: 1px;
		height: 1px;
	}
</style>
