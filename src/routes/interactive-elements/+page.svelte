<script lang="ts">
	import { onMount } from 'svelte';
	import { SortableList, removeItem, sortItems } from '#lib/index.js';
	import { defaultRootProps, getInteractiveItems } from '../fixtures.js';
	import layoutState from '../states.svelte.js';
	import '#lib/styles.css';

	let items = $state(getInteractiveItems());

	onMount(() => {
		layoutState.props = { ...defaultRootProps };
	});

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
	<title>Interactive elements — Svelte Sortable List</title>
</svelte:head>

<SortableList.Root {...layoutState.props} ondrop={handleDrop} ondragend={handleDragEnd}>
	{#each items as item, index (item.id)}
		<SortableList.Item {...item} {index}>
			<div class="ssl-item-content">
				{#if item.type === 'input'}
					<div class="form-field">
						<label for="form-field-{item.id}">{item.text}</label>
						<input id="form-field-{item.id}" type="text" value={item.value} />
					</div>
				{:else if item.type === 'textarea'}
					<div class="form-field">
						<label for="form-field-{item.id}">{item.text}</label>
						<textarea id="form-field-{item.id}">{item.value}</textarea>
					</div>
				{:else if item.type === 'select'}
					<div class="form-field">
						<label for="form-field-{item.id}">{item.text}</label>
						<select id="form-field-{item.id}" name="form-field-{item.id}">
							<option value="">--Choose an option--</option>
							<option value="option-1">Option 1</option>
							<option value="option-2" selected>Option 2</option>
							<option value="option-3">Option 3</option>
						</select>
					</div>
				{:else if item.type === 'checkbox'}
					<fieldset>
						<legend>{item.text}</legend>
						<label for="checkbox-option-1">
							<input type="checkbox" id="checkbox-option-1" name="checkbox-option-1" checked />
							Option 1
						</label>
						<label for="checkbox-option-2">
							<input type="checkbox" id="checkbox-option-2" name="checkbox-option-2" checked />
							Option 2
						</label>
						<label for="checkbox-option-3">
							<input type="checkbox" id="checkbox-option-3" name="checkbox-option-3" />
							Option 3
						</label>
					</fieldset>
				{:else if item.type === 'radio'}
					<fieldset>
						<legend>{item.text}</legend>
						<label for="radio-option-1">
							<input type="radio" id="radio-option-1" name="radio-options" />
							Option 1
						</label>
						<label for="radio-option-2">
							<input type="radio" id="radio-option-2" name="radio-options" checked />
							Option 2
						</label>
						<label for="radio-option-3">
							<input type="radio" id="radio-option-3" name="radio-options" />
							Option 3
						</label>
					</fieldset>
				{:else if item.type === 'button'}
					<div class="form-field">
						<button class="button">{item.text}</button>
					</div>
				{:else if item.type === 'a'}
					<a
						class="ssl-item-content__text"
						href="https://github.com/rodrigodagostino/svelte-sortable-list"
					>
						{item.text}
					</a>
				{/if}
			</div>
		</SortableList.Item>
	{/each}
</SortableList.Root>

<style>
	.form-field,
	fieldset {
		width: 100%;
		margin-block: 0.625rem;
	}

	label:not(:has(input[type='checkbox'])):not(:has(input[type='radio'])) {
		display: flex;
		flex-direction: column;
	}

	input[type='text'],
	textarea,
	select {
		width: 200px;
		padding: 0.25rem;
		margin-top: 0.25rem;
		background-color: var(--ssl-white-rich);
	}

	input[type='checkbox'] {
		margin: revert;
	}

	fieldset {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: 0.25rem;
		width: 200px;
		padding: 0.5rem 1rem 1rem 0.75rem;
		margin-inline: unset;
		border: 0.125rem groove var(--ssl-gray-100);
	}

	legend {
		padding-inline: 0.5rem;
	}

	button {
		margin-inline: auto;
		text-transform: inherit;
	}
</style>
