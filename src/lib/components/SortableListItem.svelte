<!--
@component
## <SortableList.Item>
Serves as an individual item within `<SortableList.Root>`. Holds the data and content for each list item, as well as the `<SortableList.Handle>` and `<SortableList.Remover>` components when needed.

### Props
- `ref`: reference to the item element (HTMLLIElement). `[$bindable]` Default: `null`.
- `id`: unique identifier for each item.
- `index`: position of the item in the list.
- `isLocked`: if `true`, will prevent the item from being dragged. Default: `false`. The parent list can also lock the item.
- `isDisabled`: if `true`, will prevent the item from being dragged and dim its appearance. Default: `false`. The parent list can also disable the item.
- `transitionIn`: animation played when the item is added to the list. Default: the built-in `scaleFly` transition, using the list's orientation and transition duration.
- `transitionOut`: animation played when the item is removed from the list. Default: the built-in `scaleFly` transition, using the list's orientation and transition duration.
- `children`: content to be rendered inside the item. Default: no content.

### Usage
```svelte
	<SortableList.Item id={item.id} {index}>
		<div class="ssl-item-content">
			{item.text}
		</div>
	</SortableList.Item>
```
-->

<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import SortableListPlaceholder from '#lib/components/SortableListPlaceholder.svelte';
	import { getSortableListRootState, setSortableListItemState } from '#lib/states/index.js';
	import { cross } from '#lib/transitions/index.js';
	import type { SortableListItemProps as ItemProps } from '#lib/types/props.js';
	import {
		dispatch,
		getHandle,
		INTERACTIVE_SELECTORS,
		isOrResidesInInteractiveElement,
	} from '#lib/utils/index.js';
	import { isKeyboardActive } from '#lib/core/drag/phases.js';
	import { createItemPosition } from '#lib/core/positioning/item.svelte.js';

	let {
		ref = $bindable(null),
		id,
		index,
		isLocked = false,
		isDisabled = false,
		transitionIn = undefined,
		transitionOut = undefined,
		children,
		...restProps
	}: ItemProps & { class?: string } = $props();

	const itemState = setSortableListItemState();

	function defaultTransition(node: HTMLElement) {
		return cross(node, rootState.crossList, {
			duration: rootState.props.transition?.duration,
			axis: rootState.props.direction === 'vertical' ? 'y' : 'x',
		});
	}
	const _transitionIn = untrack(() => transitionIn) || defaultTransition;
	const _transitionOut = untrack(() => transitionOut) || defaultTransition;

	const rootState = getSortableListRootState();

	$effect.pre(() => {
		itemState.props = {
			ref,
			id,
			index,
		};
	});

	const classes = $derived(['ssl-item', restProps.class]);

	onDestroy(() => {
		if (rootState.focusedItem === ref) rootState.focusedItem = null;
	});

	const draggedId = $derived(rootState.draggedItem ? rootState.draggedItem.id : null);
	const focusedId = $derived(rootState.focusedItem ? rootState.focusedItem.id : null);

	const isDragged = $derived(draggedId === String(id));
	const isFocused = $derived(focusedId === String(id));
	const _isLocked = $derived(isLocked || rootState.props.isLocked);
	const _isDisabled = $derived(isDisabled || rootState.props.isDisabled);

	const areInteractiveElementsTabbable = $derived(
		!isKeyboardActive(rootState.dragState) && isFocused && !_isDisabled
	);
	const hasNestedLists = $derived(itemState.childRoots.length > 0);

	$effect(() => {
		const tabIndex = areInteractiveElementsTabbable ? 0 : -1;
		ref
			?.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTORS)
			.forEach((el) => (el.tabIndex = tabIndex));
	});

	const styles = createItemPosition(rootState, {
		get index() {
			return index;
		},
		get ref() {
			return ref;
		},
		get isDragged() {
			return isDragged;
		},
	});

	async function handleFocusIn(e: FocusEvent) {
		// `focusin` bubbles, so an item of a nested list would otherwise mark this one as focused.
		if ((e.target as HTMLElement).closest('.ssl-item') !== ref) return;

		if (rootState.isPointerDrag) {
			e.preventDefault();
			return;
		}

		await tick();
		rootState.focusedItem = ref;
	}

	// `focusout` is preferred over `blur` since it detects the loss of focus
	// on the current element and it’s descendants too.
	async function handleFocusOut(e: FocusEvent) {
		const relatedTarget = e.relatedTarget as HTMLElement | null;
		if (relatedTarget?.closest('.ssl-root') !== rootState.ref || rootState.ref === relatedTarget) {
			if (!rootState.focusedItem) return;
			dispatch(ref!, 'itemfocusout', { item: rootState.focusedItem });
			await tick();
			const { activeElement } = document;
			if (activeElement !== rootState.ref && activeElement?.closest('.ssl-root') === rootState.ref)
				return;
			rootState.focusedItem = null;
		}
	}

	// Prevent context menu from opening on long-press in Chrome for Android.
	// The listener is non-passive, which forces the browser to wait for it before scrolling,
	// so it’s only attached to the parts of the item that can start a drag: the handle when
	// there is one, and nothing at all while the item can’t be dragged.
	const ontouchstart: Attachment<HTMLLIElement> = (element) => {
		if (_isLocked || _isDisabled) return;

		const handle = getHandle(element);
		const controller = new AbortController();

		(handle ?? element).addEventListener(
			'touchstart',
			(e) => {
				const target = e.target as HTMLElement | null;
				if (!target || isOrResidesInInteractiveElement(target, element)) return;

				e.preventDefault();
			},
			{ passive: false, signal: controller.signal }
		);

		return () => controller.abort();
	};
</script>

{#if isDragged}
	<SortableListPlaceholder {id} {index} />
{/if}
<!-- The roving tabindex is the keyboard drag model, and it stays in place for `role="listitem"` too. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<li
	bind:this={ref}
	{id}
	class={classes}
	style:position={styles.position}
	style:left={styles.left}
	style:top={styles.top}
	style:width={styles.width}
	style:height={styles.height}
	style:transform={styles.transform}
	style:transition={styles.transition}
	data-item-id={id}
	data-item-index={index}
	data-drag-state={isDragged ? rootState.dragState : 'idle'}
	data-is-within-bounds={!rootState.isWithinBounds && isDragged ? false : true}
	data-is-locked={_isLocked}
	data-is-disabled={_isDisabled}
	tabindex={isFocused || itemState.childRoots.some((child) => child.focusedItem) ? 0 : -1}
	role={hasNestedLists ? 'listitem' : 'option'}
	aria-disabled={_isDisabled}
	aria-label={restProps['aria-label'] || undefined}
	aria-labelledby={restProps['aria-labelledby'] || undefined}
	aria-selected={hasNestedLists ? undefined : isFocused}
	onfocusin={handleFocusIn}
	onfocusout={handleFocusOut}
	{@attach ontouchstart}
	in:_transitionIn
	out:_transitionOut
>
	{@render children?.()}
</li>

<style>
	.ssl-item {
		margin: calc(var(--ssl-gap, 12px) / 2);
		position: relative;
		list-style: none;
		user-select: none;
		z-index: 1;

		&:not([data-drag-state='idle']) {
			will-change: transform;
		}

		&:not([data-is-locked='true']):not([data-is-disabled='true']):not(:has(.ssl-handle)),
		&:not([data-is-locked='true']):not([data-is-disabled='true']) :global(.ssl-handle) {
			touch-action: none;
		}

		&:not(:has(.ssl-handle)),
		&:not([data-is-locked='true']):not([data-is-disabled='true']) :global(.ssl-handle) {
			cursor: grab;
		}

		&[data-drag-state*='ptr-drag'],
		&[data-drag-state*='ptr-drag']:not([data-is-locked='true']):not([data-is-disabled='true'])
			:global(.ssl-handle) {
			cursor: grabbing;
		}

		&[data-is-locked='true'] {
			cursor: initial;
		}

		&[aria-disabled='true'] {
			cursor: not-allowed;

			& > :global(*) {
				pointer-events: none;
			}
		}

		&[data-drag-state='ptr-dropping'],
		&[data-drag-state='ptr-canceling'],
		&[data-drag-state*='kbd'],
		:global(.ssl-root[data-is-group-dragging='true']) > &[data-drag-state='idle'],
		:global(.ssl-root:not([data-drag-state='idle'])) > &[data-drag-state='idle'] {
			transition: transform var(--ssl-transition-duration, 320ms);
		}

		&[data-drag-state='ptr-dropping'],
		&[data-drag-state='ptr-canceling'] {
			transition-timing-function: var(--ssl-transition-easing, cubic-bezier(0.2, 1, 0.1, 1));
		}

		&[data-drag-state*='ptr'] {
			margin: 0;
			z-index: 9999;
		}

		&[data-drag-state*='kbd'] {
			z-index: 2;
		}

		&:has(:global(.ssl-root:not([data-drag-state='idle']))) {
			z-index: 9999;
		}
	}
</style>
