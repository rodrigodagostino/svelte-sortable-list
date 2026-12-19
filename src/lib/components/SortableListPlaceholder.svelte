<!--
@component
## SortableListPlaceholder
Serves as a stand-in for the dragged item’s original position. Rendered by `<SortableList.Item>` for the item currently being dragged within its own list, and by `<SortableList.Root>` itself when the list is the target of a cross-list drag, to mark where the incoming item would land.

### Props
- `ref`: reference to the placeholder element (HTMLLIElement). `[$bindable]`
- `id`: unique identifier of the item being replaced by the placeholder.
- `index`: position of the placeholder in the list.

### Usage
```svelte
	<SortableListPlaceholder {id} {index} />
```
-->

<script lang="ts">
	import { createPlaceholderPosition } from '#lib/core/positioning/placeholder.svelte.js';
	import type { Attachment } from 'svelte/attachments';
	import { linear } from 'svelte/easing';
	import { getSortableListRootState } from '#lib/states/index.js';
	import { cross } from '#lib/transitions/index.js';
	import type { SortableListPlaceholderProps as PlaceholderProps } from '#lib/types/props.js';
	import { preserveSelectedOptions } from '#lib/utils/index.js';

	let {
		ref = $bindable(null),
		id,
		index,
		...restProps
	}: PlaceholderProps & { class?: string } = $props();

	function conditionalTransition(node: HTMLElement) {
		if (!isPeerPlaceholder) return {};
		return cross(node, rootState.crossList, {
			duration: rootState.props.transition?.duration,
			easing: linear,
			axis: isVertical ? 'y' : 'x',
			metrics: {
				width: styles.draggedRect?.width ?? 0,
				height: styles.draggedRect?.height ?? 0,
				margin: [rootState.props.gap! / 2, rootState.props.gap! / 2],
			},
		});
	}

	const rootState = getSortableListRootState();
	const styles = createPlaceholderPosition(rootState, () => ref);
	const classes = $derived(['ssl-placeholder', restProps.class]);

	const content: Attachment<HTMLLIElement> = (node) => {
		const { draggedItem } = styles.sourceState;
		if (!draggedItem) return;

		const clone = draggedItem.cloneNode(true) as HTMLLIElement;
		preserveSelectedOptions(draggedItem, clone);
		clone.querySelectorAll('[id], [name], [for]').forEach((element) => {
			element.removeAttribute('id');
			element.removeAttribute('name');
			element.removeAttribute('for');
		});
		node.replaceChildren(...clone.childNodes);

		return () => node.replaceChildren();
	};

	let isVertical = $derived(rootState.props.direction === 'vertical');
	const isPeerPlaceholder = rootState.crossList?.targetList?.state === rootState;
	let isPositioned = $state(!isPeerPlaceholder);
</script>

<li
	bind:this={ref}
	class={classes}
	style:width={styles.width}
	style:height={styles.height}
	style:margin={styles.margin}
	style:transform={styles.transform}
	style:transition={isPositioned ? undefined : 'none'}
	style:overflow={styles.overflow}
	data-item-id={id}
	data-item-index={index}
	data-drag-state={styles.sourceState.dragState}
	aria-hidden="true"
	inert
	onintroend={() => (isPositioned = true)}
	transition:conditionalTransition
	{@attach content}
></li>

<style>
	.ssl-placeholder {
		flex-shrink: 0;
		position: relative;
		list-style: none;
		user-select: none;
		transition:
			width var(--ssl-transition-duration, 320ms),
			height var(--ssl-transition-duration, 320ms),
			margin var(--ssl-transition-duration, 320ms),
			transform var(--ssl-transition-duration, 320ms);
	}
</style>
