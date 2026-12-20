import { untrack } from 'svelte';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
import { getIndex, getItemRect } from '#lib/utils/index.js';
import { origin, targetTransform } from './transforms.js';

export function createPlaceholderPosition(
	rootState: RootState,
	getRef: () => HTMLLIElement | null
) {
	const sourceState = $derived(
		rootState.draggedItem || !rootState.crossList
			? rootState
			: (rootState.crossList.sourceList?.state ?? rootState)
	);

	const draggedIndex = $derived(sourceState.draggedItem ? getIndex(sourceState.draggedItem) : null);
	const draggedRect = $derived(
		sourceState.itemRects && typeof draggedIndex === 'number'
			? sourceState.itemRects[draggedIndex]
			: null
	);
	const targetIndex = $derived(
		rootState.isSource && rootState.crossList?.targetList
			? null
			: sourceState.targetItem
				? getIndex(sourceState.targetItem)
				: null
	);
	const targetRect = $derived(
		sourceState.itemRects && typeof targetIndex === 'number'
			? sourceState.itemRects[targetIndex]
			: null
	);

	const isVertical = $derived(rootState.props.direction === 'vertical');

	const closing = $derived(
		rootState.crossList?.sourceList?.state === rootState &&
			!!rootState.crossList.targetList &&
			rootState.dragState.includes('drop')
	);
	const collapsed = $derived(
		closing || (!rootState.isWithinBounds && rootState.props.canRemoveOnDropOut)
	);
	const gap = 'calc(var(--ssl-gap, 12px) / 2)';

	function getStyleTransform() {
		if (rootState.crossList?.targetList?.state === rootState) return getPeerTransform();

		if (rootState.isWrapping) return origin;

		if (!draggedRect || !targetRect || draggedIndex === null || targetIndex === null) return origin;

		return targetTransform(rootState, draggedRect, targetRect, draggedIndex, targetIndex);
	}

	function getPeerTransform() {
		const ref = getRef();
		const { targetItemId, targetItemRect, placeholderRect } = rootState.crossList?.targetList ?? {};
		if (!ref || targetItemId == null || !targetItemRect) return origin;
		// The placeholder is appended when `targetList` is set,
		// so it is still missing when the pointer first enters this list.
		const rect = placeholderRect ?? getItemRect(ref);

		return `translate3d(${targetItemRect.x - rect.x}px, ${targetItemRect.y - rect.y}px, 0)`;
	}

	const styleTransform = $derived.by(() => {
		void rootState.targetItem;
		if (rootState.crossList) void rootState.crossList.targetList;
		getRef();
		return untrack(() => getStyleTransform());
	});

	return {
		get width() {
			return !isVertical && collapsed ? 0 : `${draggedRect?.width}px`;
		},
		get height() {
			if (rootState.isWrapping && rootState.draggedItem) return undefined;
			return isVertical && collapsed ? 0 : `${draggedRect?.height}px`;
		},
		get margin() {
			if (!collapsed) return gap;
			return isVertical ? `0 ${gap}` : `${gap} 0`;
		},
		get transform() {
			return styleTransform;
		},
		get overflow() {
			return rootState.props.canRemoveOnDropOut || closing ? 'clip' : undefined;
		},
		get sourceState() {
			return sourceState;
		},
		get draggedRect() {
			return draggedRect;
		},
	};
}
