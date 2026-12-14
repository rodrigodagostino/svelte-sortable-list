<script lang="ts">
	import { SortableList, sortItems, removeItem } from '#lib/index.js';
	import { getDefaultItems } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';

	const layoutState = getLayoutState();

	let items = $state(getDefaultItems(20));

	function handleDrop(e: SortableList.RootEvents['ondrop']) {
		const { draggedItemIndex, isWithinBounds, canRemoveOnDropOut } = e;
		if (!isWithinBounds && canRemoveOnDropOut) items = removeItem(items, draggedItemIndex);
	}

	function handleDragEnd(e: SortableList.RootEvents['ondragend']) {
		const { draggedItemIndex, targetItemIndex, isCanceled } = e;
		if (!isCanceled && typeof targetItemIndex === 'number' && draggedItemIndex !== targetItemIndex)
			items = sortItems(items, draggedItemIndex, targetItemIndex);
	}
</script>

<svelte:head>
	<title>With wrapping — Svelte Sortable List</title>
</svelte:head>

<SortableList.Root {...layoutState.props} ondrop={handleDrop} ondragend={handleDragEnd}>
	{#each items as item, index (item.id)}
		<SortableList.Item {...item} {index}>
			<div class="ssl-item-content">
				<span class="ssl-item-content__text">{item.text}</span>
			</div>
		</SortableList.Item>
	{/each}
</SortableList.Root>

<style>
	:global([data-page-pathname='with-wrapping']) {
		& .app-main .container {
			max-width: 63.75rem;
		}

		& .ssl-root {
			justify-content: center;
			align-items: center;
		}

		& .ssl-item-content {
			width: 10rem;
		}
	}
</style>
