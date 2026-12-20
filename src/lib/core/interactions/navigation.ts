import type { SortableListRootState as RootState } from '#lib/states/index.js';
import { getItems, getItemSibling, getTargetItemFields } from '#lib/utils/index.js';

type Step = 1 | -1;
type Movement = { step: Step; kind: 'edge' | 'sibling' | 'peer' };

export function getMovement(key: string, state: RootState): Movement | undefined {
	if (key === 'Home' || key === 'End') return { kind: 'edge', step: key === 'Home' ? -1 : 1 };

	const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
	if (!horizontal && key !== 'ArrowUp' && key !== 'ArrowDown') return;
	const backwards = horizontal ? (key === 'ArrowLeft') !== state.isRTL : key === 'ArrowUp';
	const alongList = horizontal === (state.props.direction === 'horizontal');
	return { kind: alongList ? 'sibling' : 'peer', step: backwards ? -1 : 1 };
}

function getNextItem(
	list: HTMLUListElement,
	current: HTMLLIElement | null,
	movement: Movement,
	includePlaceholder = false
) {
	if (movement.kind === 'sibling' && current)
		return getItemSibling(current, movement.step, !includePlaceholder);

	const items = getItems(list, !includePlaceholder);
	return movement.kind === 'edge' && movement.step === 1 ? items[items.length - 1] : items[0];
}

export function moveFocus(state: RootState, movement: Movement) {
	if (movement.kind === 'peer') {
		state.crossList?.focusPeer(state, movement.step);
		return true;
	}
	const next = getNextItem(state.ref!, state.focusedItem, movement);
	if (!next || next === state.focusedItem) return false;
	next.focus({ preventScroll: true });
	return true;
}

export function moveTarget(state: RootState, movement: Movement) {
	const { crossList, draggedItem } = state;
	if (!draggedItem || !state.itemRects) return false;
	if (movement.kind === 'peer') return crossList?.moveTarget(state, movement.step) ?? false;

	const peer = crossList?.targetList;
	if (crossList && peer?.targetItem) {
		// The peer placeholder represents a valid insertion point after its last item.
		const next = getNextItem(peer.ref, peer.targetItem, movement, true);
		if (!next || next === peer.targetItem) return false;
		crossList.targetList = { ...peer, ...getTargetItemFields(next) };
	} else {
		const current = state.targetItem ?? draggedItem;
		const next = getNextItem(state.ref!, current, movement);
		if (!next || next === current) return false;
		state.targetItem = next;
	}
	return true;
}
