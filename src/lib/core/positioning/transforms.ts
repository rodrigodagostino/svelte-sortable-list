import type { SortableListRootState as RootState } from '#lib/states/index.js';
import type { ItemRect } from '#lib/types/index.js';
import {
	calculateTranslate,
	calculateTranslateWithAlignment,
	isInSameRow,
	keepWithinBounds,
} from '#lib/utils/index.js';

export const origin = 'translate3d(0, 0, 0)';

// Measurements from the start of the drag exclude in-flight translations.
export function scrolledRect(state: RootState, index: number | null) {
	if (!state.itemRects || index === null) return null;
	const rect = state.itemRects[index];
	const { left, top } = state.scrollOffset;
	return !left && !top ? rect : new DOMRect(rect.x - left, rect.y - top, rect.width, rect.height);
}

export function targetOffset(
	state: RootState,
	dragged: ItemRect | DOMRect,
	target: ItemRect | DOMRect,
	draggedIndex: number,
	targetIndex: number
) {
	const vertical = state.props.direction === 'vertical';
	const x = vertical ? 0 : calculateTranslate('x', target, dragged, draggedIndex, targetIndex);
	const y = vertical
		? calculateTranslate('y', target, dragged, draggedIndex, targetIndex)
		: isInSameRow(dragged, target)
			? 0
			: calculateTranslateWithAlignment(state.ref!, target, dragged);
	return { x, y };
}

export function targetTransform(...args: Parameters<typeof targetOffset>) {
	const { x, y } = targetOffset(...args);
	return `translate3d(${x}px, ${y}px, 0)`;
}

export function pointerTransform(state: RootState, dragged: ItemRect | DOMRect) {
	const { pointer, pointerOrigin, props } = state;
	if (!pointer || !pointerOrigin) return origin;
	const bounds = props.hasBounds ? (state.rect ?? state.ref!.getBoundingClientRect()) : null;

	function offset(axis: 'x' | 'y', position: number, start: number) {
		const mainAxis = props.direction === 'vertical' ? 'y' : 'x';
		if (props.hasLockedAxis && axis !== mainAxis) return 0;
		return bounds
			? keepWithinBounds(axis, position, start, bounds, dragged, props.gap!)
			: position - start;
	}

	const x = offset('x', pointer.x, pointerOrigin.x);
	const y = offset('y', pointer.y, pointerOrigin.y);
	return `translate3d(${x}px, ${y}px, 0)`;
}
