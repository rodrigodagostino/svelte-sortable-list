import { tick } from 'svelte';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
import { getIndex } from '#lib/utils/data-extraction.js';
import { dragEvent } from '../drag/events.js';
import type { DragLifecycle } from '../drag/lifecycle.js';
import { isKeyboardActive } from '../drag/phases.js';
import type { Tracking } from '../drag/tracking.svelte.js';
import { getMovement, moveFocus, moveTarget } from './navigation.js';

function announcementContext(state: RootState) {
	const draggedItem = state.draggedItem!;
	return {
		sourceList: state.ref!,
		sourceListIndex: state.props.index,
		draggedItem,
		draggedItemIndex: getIndex(draggedItem),
		draggedItemType: draggedItem.querySelector('.ssl-root') ? ('list' as const) : ('item' as const),
	};
}

export function createKeyboard(
	state: RootState,
	drag: DragLifecycle,
	tracking: Tracking,
	cancelPointer: () => void,
	announce: (text: string) => void
) {
	const { crossList } = state;

	async function toggleDrag(e: KeyboardEvent, target: HTMLElement) {
		// Leave Space available to interactive children of the item.
		if (!target.classList.contains('ssl-item')) return;
		e.preventDefault();
		if (
			state.props.isLocked ||
			target.dataset.isLocked === 'true' ||
			target.getAttribute('aria-disabled') === 'true' ||
			!state.focusedItem ||
			e.repeat
		)
			return;

		if (state.dragState === 'idle') {
			if (crossList?.isOtherDragActive(state) || state.isNestedDragActive()) return;
			await drag.start('keyboard', state.focusedItem);
			if (!drag.destroyed) announce(state.props.announcements!.lifted(announcementContext(state)));
			return;
		}

		if (!state.draggedItem) return;
		const peer = crossList?.targetList;
		announce(
			state.props.announcements!.dropped({
				...announcementContext(state),
				targetList: peer?.ref ?? null,
				targetListIndex: peer?.index ?? null,
				targetItem: peer?.targetItem ?? state.targetItem,
				targetItemIndex:
					peer?.targetItemIndex ?? (state.targetItem ? getIndex(state.targetItem) : null),
			})
		);
		drag.drop(state.focusedItem, 'kbd-drop');
	}

	async function reportMovement() {
		state.dragState = 'kbd-dragging';
		// Wait for the placeholder when moving into an empty peer.
		await tick();
		if (drag.destroyed || !state.targetItem || !state.draggedItem) return;
		state.props.ondrag?.(dragEvent(state, 'keyboard'));
		const peer = crossList?.targetList;
		announce(
			state.props.announcements!.dragged({
				...announcementContext(state),
				targetList: peer?.ref,
				targetListIndex: peer?.index,
				targetItem: peer?.targetItem ?? state.targetItem,
				targetItemIndex: peer?.targetItemIndex ?? getIndex(state.targetItem),
			})
		);
	}

	return async function handleKeyDown(e: KeyboardEvent, target = e.target as HTMLElement) {
		// Nested lists and interactive children handle their own keys.
		if (
			target.closest('.ssl-root') !== state.ref ||
			(target !== state.ref && target !== state.focusedItem)
		)
			return;
		const { key } = e;
		const movement = getMovement(key, state);
		if (!movement && key !== ' ' && key !== 'Escape') return;
		await drag.interrupt(e);
		if (drag.destroyed) return;

		// Interrupting a peer drop may have moved the focused item to another list.
		const { activeElement } = document;
		if (crossList && !state.ref!.contains(activeElement)) {
			const peer = crossList.getPeerLists(state).find((list) => list.ref.contains(activeElement));
			if (peer) {
				peer.state.handleKeyDown?.(e, activeElement as HTMLElement);
				return;
			}
		}

		if (key === ' ') return toggleDrag(e, target);
		if (movement) {
			e.preventDefault();
			if (isKeyboardActive(state.dragState)) {
				if (!moveTarget(state, movement)) return;
				await reportMovement();
			} else if (!moveFocus(state, movement)) return;
		} else {
			if (!state.draggedItem) return;
			// Escape should cancel the drag without closing its dialog.
			if (state.ref!.closest('dialog')) e.preventDefault();
			if (state.isPointerDrag) return cancelPointer();
			announce(state.props.announcements!.canceled(announcementContext(state)));
			drag.drop(state.draggedItem, 'kbd-cancel');
		}

		await tick();
		if (!drag.destroyed) tracking.reveal(movement?.step ?? -1);
	};
}
