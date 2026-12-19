import type { SortableListRootState as RootState } from '#lib/states/index.js';
import type { DragStartEvent, DragEvent, DropEvent } from '#lib/types/index.js';
import { getIndex, getPeerTargetFields } from '#lib/utils/data-extraction.js';
import type { DropAction } from './phases.js';

export function dragStartEvent(
	state: RootState,
	deviceType: DragStartEvent['deviceType'],
	draggedItem: HTMLLIElement,
	draggedItemIndex = getIndex(draggedItem)
): DragStartEvent {
	return {
		deviceType,
		sourceList: state.ref!,
		sourceListId: state.props.id,
		sourceListIndex: state.props.index,
		draggedItem,
		draggedItemId: draggedItem.id,
		draggedItemIndex,
		isWithinBounds: state.isWithinBounds,
		canRemoveOnDropOut: state.props.canRemoveOnDropOut ?? false,
	};
}

export function dragEvent(
	state: RootState,
	deviceType: DragEvent['deviceType'],
	draggedItemIndex = getIndex(state.draggedItem!),
	targetItemIndex = state.targetItem ? getIndex(state.targetItem) : null
): DragEvent {
	const { targetItem } = state;
	return {
		...dragStartEvent(state, deviceType, state.draggedItem!, draggedItemIndex),
		targetItem,
		targetItemId: targetItem?.id ?? null,
		targetItemIndex,
		...getPeerTargetFields(state.crossList, state),
	};
}

export function dropEvent(
	state: RootState,
	action: DropAction,
	draggedIndex?: number,
	targetIndex?: number | null
): DropEvent {
	const device = action.startsWith('ptr') ? 'pointer' : 'keyboard';
	return {
		...dragEvent(state, device, draggedIndex, targetIndex),
		isCanceled: action.endsWith('cancel'),
	};
}
