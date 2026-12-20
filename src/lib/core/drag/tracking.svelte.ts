import { flushSync } from 'svelte';
import { createWrappingPreview } from '../positioning/wrapping.svelte.js';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
import {
	addScrollListener,
	areColliding,
	canScroll,
	getClosestScrollableAncestor,
	getCollidingItemRect,
	getItemRectWithOffset,
	getPlaceholder,
	getVisibleRange,
	isFullyVisible,
	isRootElement,
	removeScrollListener,
	scrollIntoView,
	updateFixedOrigin,
	updateScrollOffset,
} from '#lib/utils/index.js';
import type { AutoScrollModule } from '#lib/types/modules.js';
import { isPointerActive } from './phases.js';
import { dragEvent } from './events.js';

export type Tracking = ReturnType<typeof createTracking>;

// Scroll events and pointer moves share a frame budget. Only pointer moves emit ondrag.
export function createTracking(rootState: RootState, autoScroll?: AutoScrollModule) {
	const { crossList } = rootState;
	createWrappingPreview(rootState);
	const ref = $derived(rootState.ref);
	const scrollableAncestor = $derived(ref ? getClosestScrollableAncestor(ref) : undefined);
	let scrollOrigin = { left: 0, top: 0 };
	const isScrollingDocument = $derived(
		scrollableAncestor ? isRootElement(scrollableAncestor, rootState.props.direction) : false
	);

	function resetOrigin() {
		scrollOrigin = {
			left: scrollableAncestor?.scrollLeft ?? 0,
			top: scrollableAncestor?.scrollTop ?? 0,
		};
		rootState.scrollOffset = { left: 0, top: 0 };
	}

	function refreshScrollOffset() {
		const scrollOffset = updateScrollOffset(
			scrollableAncestor,
			scrollOrigin,
			rootState.scrollOffset
		);
		if (scrollOffset === rootState.scrollOffset) return;

		rootState.scrollOffset = scrollOffset;
		rootState.fixedOrigin = updateFixedOrigin(ref!, rootState.fixedOrigin);
	}

	function updateTargetItem() {
		if (!rootState.itemRects || !ref || !rootState.draggedItem) return;

		const draggedRect = rootState.draggedItem.getBoundingClientRect();
		rootState.rect = ref.getBoundingClientRect();
		rootState.isWithinBounds = areColliding(draggedRect, rootState.rect);
		refreshScrollOffset();
		rootState.visibleRange = getVisibleRange(
			rootState.itemRects,
			draggedRect,
			rootState.props.gap!,
			rootState.scrollOffset
		);

		// Offset the dragged rect by the current scroll.
		const draggedRectWithOffset = getItemRectWithOffset(draggedRect, rootState.scrollOffset);
		const preview = rootState.wrappedPreview;
		const collidingItemRect = getCollidingItemRect(
			draggedRectWithOffset,
			preview?.slots ?? rootState.itemRects
		);
		if (preview?.blocked) {
			if (preview.blocked === collidingItemRect) return;
			preview.blocked = undefined;
		}
		if (collidingItemRect) {
			rootState.targetItem = collidingItemRect.ref;
			if (crossList) crossList.targetList = null;
			return;
		} else if (rootState.props.canClearOnDragOut && !rootState.isWithinBounds)
			rootState.targetItem = rootState.draggedItem;

		crossList?.updateTarget(rootState, draggedRect);
	}

	let scrollRafId: number | null = null;
	let scrollEventTarget: Document | HTMLElement | null = null;
	function handleScroll() {
		// Only retarget while the pointer is actually dragging.
		if (!isPointerActive(rootState.dragState)) {
			refreshScrollOffset();
			return;
		}

		// The pointer frame retargets as well, so only one of the two may run per frame.
		if (pointerMoveRafId || scrollRafId) return;

		scrollRafId = requestAnimationFrame(() => {
			// If a pointer frame was requested after this one, let it do the retargeting.
			if (!pointerMoveRafId) updateTargetItem();
			scrollRafId = null;
		});
	}

	let pointerMoveRafId: number | null = null;
	let lastClientX = 0;
	let lastClientY = 0;

	function move(e: PointerEvent) {
		if (!isPointerActive(rootState.dragState)) return;
		lastClientX = e.clientX;
		lastClientY = e.clientY;
		if (pointerMoveRafId) return;

		pointerMoveRafId = requestAnimationFrame(() => {
			if (rootState.dragState === 'ptr-drag-starting') rootState.dragState = 'ptr-dragging';

			pointerMoveRafId = null;
			if (!rootState.draggedItem) return;

			rootState.pointer = { x: lastClientX, y: lastClientY };
			// Measure the current pointer position even for a single move between rows.
			if (rootState.isWrapping) flushSync();
			updateTargetItem();

			rootState.props.ondrag?.(dragEvent(rootState, 'pointer'));

			if (autoScroll && scrollableAncestor && canScroll(scrollableAncestor))
				autoScroll.update(scrollableAncestor, lastClientX, lastClientY, isScrollingDocument);
		});
	}

	function stopFrames() {
		autoScroll?.stop();
		if (pointerMoveRafId !== null) cancelAnimationFrame(pointerMoveRafId);
		if (scrollRafId !== null) cancelAnimationFrame(scrollRafId);
		pointerMoveRafId = scrollRafId = null;
	}

	function listen() {
		scrollEventTarget = addScrollListener(scrollableAncestor, handleScroll);
	}

	function stopListening() {
		scrollEventTarget = removeScrollListener(scrollEventTarget, handleScroll);
	}

	function reveal(step: 1 | -1) {
		const scrollTarget =
			rootState.dragState !== 'kbd-dragging'
				? rootState.focusedItem
				: crossList?.targetList
					? crossList.targetList.targetItem
					: rootState.wrappedPreview
						? getPlaceholder(rootState.ref!)
						: rootState.targetItem;

		if (scrollTarget && scrollableAncestor && !isFullyVisible(scrollTarget, scrollableAncestor))
			scrollIntoView(
				scrollTarget,
				scrollableAncestor,
				rootState.props.direction,
				step,
				isScrollingDocument,
				autoScroll?.margin
			);
	}

	return { resetOrigin, move, stopFrames, listen, stopListening, reveal };
}
