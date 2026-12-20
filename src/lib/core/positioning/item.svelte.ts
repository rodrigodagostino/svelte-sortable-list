import { untrack } from 'svelte';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
import {
	calculateTranslate,
	calculateTranslateWithAlignment,
	getIndex,
	getItemRect,
	isInSameRow,
	toFixedPosition,
} from '#lib/utils/index.js';
import {
	origin,
	pointerTransform,
	scrolledRect,
	targetOffset,
	targetTransform,
} from './transforms.js';

interface Item {
	readonly index: number;
	readonly ref: HTMLLIElement | null;
	readonly isDragged: boolean;
}

export function createItemPosition(rootState: RootState, item: Item) {
	const rect = $derived(rootState.itemRects ? rootState.itemRects[item.index] : null);
	const draggedIndex = $derived(rootState.draggedItem ? getIndex(rootState.draggedItem) : null);

	const draggedRect = $derived(scrolledRect(rootState, draggedIndex));
	const targetIndex = $derived(
		rootState.isSource && rootState.crossList?.targetList
			? null
			: rootState.targetItem
				? getIndex(rootState.targetItem)
				: null
	);

	const targetRect = $derived(scrolledRect(rootState, targetIndex));
	const placeholderRect = $derived(
		item.isDragged ? rootState.wrappedPreview?.placeholderRect : undefined
	);
	const size = $derived(
		placeholderRect && (rootState.isKeyboardDrag || rootState.dragState.includes('drop'))
			? placeholderRect
			: rect
	);

	// A pointer drop animates the transform to zero, so anchor the fixed
	// element at its destination first. Keyboard moves keep the original anchor.
	function getAnchor() {
		if (!item.isDragged || !rect) return;
		if (rootState.dragState === 'ptr-drop-starting' || rootState.dragState === 'ptr-dropping') {
			const peer = rootState.crossList?.targetList?.targetItem;
			if (peer) return getItemRect(peer);
			if (placeholderRect)
				return {
					x: placeholderRect.x - rootState.scrollOffset.left,
					y: placeholderRect.y - rootState.scrollOffset.top,
				};
			if (draggedRect && targetRect && draggedIndex !== null && targetIndex !== null) {
				const offset = targetOffset(rootState, draggedRect, targetRect, draggedIndex, targetIndex);
				return { x: draggedRect.x + offset.x, y: draggedRect.y + offset.y };
			}
		}
		if (rootState.isKeyboardDrag && draggedRect) {
			const margin = rootState.props.gap! / 2;
			return { x: draggedRect.x - margin, y: draggedRect.y - margin };
		}
		return rect;
	}

	function getStyleTransform() {
		if (rootState.crossList?.targetList?.state === rootState) return getPeerNeighborTransform();

		if (
			rootState.dragState === 'idle' ||
			rootState.dragState === 'ptr-canceling' ||
			rootState.dragState === 'kbd-canceling' ||
			!rootState.itemRects ||
			!rootState.draggedItem ||
			!rect ||
			draggedIndex === null ||
			!draggedRect
		)
			return undefined;

		if (!item.isDragged) return getNeighborTransform();

		if (rootState.isKeyboardDrag) return getKeyboardTransform();
		if (rootState.dragState === 'ptr-removing') return item.ref?.style.transform;
		if (rootState.dragState === 'ptr-dropping') return origin;
		if (rootState.dragState === 'ptr-drop-starting') return getStartingDropTransform();

		return pointerTransform(rootState, draggedRect);
	}

	function getPeerNeighborTransform() {
		const sourceList = rootState.crossList?.sourceList;
		const targetList = rootState.crossList?.targetList;
		if (
			!targetList ||
			!sourceList ||
			typeof targetList.targetItemIndex !== 'number' ||
			item.index < targetList.targetItemIndex ||
			!sourceList.state.itemRects
		)
			return undefined;

		const sourceDraggedRect = sourceList.state.itemRects[getIndex(sourceList.draggedItem)];
		const x =
			rootState.props.direction === 'vertical'
				? 0
				: (rootState.isRTL ? -1 : 1) * (sourceDraggedRect.width + rootState.props.gap!);
		const y =
			rootState.props.direction === 'vertical'
				? sourceDraggedRect.height + rootState.props.gap!
				: 0;

		return `translate3d(${x}px, ${y}px, 0)`;
	}

	function getNeighborTransform() {
		if (rootState.isWrapping) return undefined;
		if (rootState.props.canRemoveOnDropOut && !rootState.isWithinBounds) return undefined;

		if (
			targetIndex === null ||
			// Check if the item is outside the range between
			// the dragged item’s origin and the target item.
			item.index < Math.min(draggedIndex!, targetIndex) ||
			item.index > Math.max(draggedIndex!, targetIndex)
		)
			return undefined;

		const step = item.index > draggedIndex! ? -1 : 1;
		const direction = rootState.isRTL ? -step : step;
		const neighborRect = rootState.itemRects![item.index + step];
		const isSameRow = isInSameRow(rect!, neighborRect);

		const x =
			rootState.props.direction === 'vertical'
				? 0
				: isSameRow
					? direction * (draggedRect!.width + rootState.props.gap!)
					: neighborRect.right - rect!.right;
		const y =
			rootState.props.direction === 'vertical'
				? direction * (draggedRect!.height + rootState.props.gap!)
				: isSameRow
					? 0
					: calculateTranslateWithAlignment(rootState.ref!, neighborRect, rect!);

		return `translate3d(${x}px, ${y}px, 0)`;
	}

	function getKeyboardTransform() {
		const targetList = rootState.crossList?.targetList;
		if (targetList) {
			const peerTargetRect = targetList.targetItem ? getItemRect(targetList.targetItem) : null;

			if (!peerTargetRect) return origin;

			const x = peerTargetRect.x - draggedRect!.x;
			const y = peerTargetRect.y - draggedRect!.y;
			return `translate3d(${x}px, ${y}px, 0)`;
		}

		if (!targetRect || typeof targetIndex !== 'number') return origin;

		if (rootState.isWrapping)
			return placeholderRect && rect
				? `translate3d(${placeholderRect.x - rect.x}px, ${placeholderRect.y - rect.y}px, 0)`
				: origin;
		return targetTransform(rootState, draggedRect!, targetRect, draggedIndex!, targetIndex);
	}

	function getStartingDropTransform() {
		// Take a live read of the dragged item’s rect to avoid stale values.
		const draggedRectLive = rootState.draggedItem!.getBoundingClientRect();
		if ((rootState.crossList?.targetList?.targetItem || placeholderRect) && anchor) {
			const x = draggedRectLive.x - anchor.x;
			const y = draggedRectLive.y - anchor.y;
			return `translate3d(${x}px, ${y}px, 0)`;
		}

		if (!targetRect || typeof targetIndex !== 'number') return origin;

		const x =
			rootState.props.direction === 'vertical'
				? draggedRectLive.x - targetRect.x + (draggedRectLive.width - targetRect.width) / 2
				: calculateTranslate('x', draggedRectLive, targetRect, draggedIndex!, targetIndex);
		const y =
			rootState.props.direction === 'vertical'
				? calculateTranslate('y', draggedRectLive, targetRect, draggedIndex!, targetIndex)
				: calculateTranslateWithAlignment(rootState.ref!, draggedRectLive, targetRect);

		return `translate3d(${x}px, ${y}px, 0)`;
	}

	function getStyleTransition() {
		const { visibleRange } = rootState;
		if (item.isDragged || !visibleRange) return undefined;
		// Items that cannot be seen while they shift take their new place at once, so long lists don’t
		// run a transition for each of them.
		return item.index < visibleRange.first || item.index > visibleRange.last ? 'none' : undefined;
	}

	// Subscribe only to changes that can affect each style. In particular, only
	// the dragged item needs a new transform for every pointer frame.
	const anchor = $derived.by(() => {
		void rootState.dragState;
		void rootState.fixedOrigin;
		void rootState.scrollOffset;
		return untrack(getAnchor);
	});

	const styleTransform = $derived.by(() => {
		void rootState.dragState;
		if (rootState.isKeyboardDrag) {
			void rootState.scrollOffset;
			void placeholderRect;
		}
		if (item.isDragged) void rootState.pointer;
		void rootState.targetItem;
		void rootState.isWithinBounds;
		if (rootState.crossList) {
			void rootState.crossList.sourceList;
			if (rootState.isSource || rootState.isTarget) void rootState.crossList.targetList;
		}
		return untrack(getStyleTransform);
	});

	const styleTransition = $derived.by(() => {
		void styleTransform;
		void rootState.dragState;
		if (rootState.crossList) void rootState.crossList.sourceList;
		return untrack(getStyleTransition);
	});

	return {
		get position() {
			return anchor ? 'fixed' : undefined;
		},
		get left() {
			return anchor ? `${toFixedPosition('x', anchor.x, rootState.fixedOrigin)}px` : undefined;
		},
		get top() {
			return anchor ? `${toFixedPosition('y', anchor.y, rootState.fixedOrigin)}px` : undefined;
		},
		get width() {
			return item.isDragged && size ? `${size.width}px` : undefined;
		},
		get height() {
			return item.isDragged && size ? `${size.height}px` : undefined;
		},
		get transform() {
			return styleTransform;
		},
		get transition() {
			return styleTransition;
		},
	};
}
