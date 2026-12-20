<script lang="ts">
	import { SortableList, sortItems, removeItem } from '#lib/index.js';
	import { wrapping } from '#lib/modules/index.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';

	const layoutState = getLayoutState();

	const sizes = [
		[216, 104],
		[112, 64],
		[160, 80],
		[128, 112],
		[176, 64],
		[120, 88],
		[192, 112],
		[144, 64],
		[224, 80],
		[112, 104],
		[160, 64],
		[208, 96],
		[128, 72],
		[144, 112],
		[184, 80],
	];
	let items = $state(sizes.map(([width, height], i) => ({ id: i + 1, width, height })));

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
	<title>Wrapping with varying sizes — Svelte Sortable List</title>
</svelte:head>

<SortableList.Root
	{...layoutState.props}
	modules={[wrapping()]}
	ondrop={handleDrop}
	ondragend={handleDragEnd}
>
	{#each items as item, index (item.id)}
		<SortableList.Item id="list-item-{item.id}" {index}>
			<div class="ssl-item-content" style:width="{item.width}px" style:height="{item.height}px">
				<span class="ssl-item-content__text">Item {item.id}</span>
				<small>{item.width} × {item.height}</small>
			</div>
		</SortableList.Item>
	{/each}
</SortableList.Root>

<style>
	:global([data-page-pathname='wrapping-varying-sizes']) {
		& .app-main .container {
			width: 52rem;
		}

		& .ssl-root {
			justify-content: center;
			align-items: center;
		}
	}

	.ssl-item-content {
		flex-direction: column;
		justify-content: center;
		gap: 0.25rem;
		padding: 0.5rem;
	}

	.ssl-item-content__text {
		margin: 0;
		font-weight: 600;
	}

	small {
		font-variant-numeric: tabular-nums;
		color: var(--ssl-gray-600);
	}
</style>
