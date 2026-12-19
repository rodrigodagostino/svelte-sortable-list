import type { SortableListRootState as RootState } from '#lib/states/index.js';
import {
	endPointerSession,
	getHandle,
	isActivePointer,
	isOrResidesInInteractiveElement,
	startPointerSession,
} from '#lib/utils/index.js';
import { tick } from 'svelte';
import type { DragLifecycle } from '../drag/lifecycle.js';
import type { Tracking } from '../drag/tracking.svelte.js';
import { isKeyboardActive } from '../drag/phases.js';

function canStartDrag(e: PointerEvent, item: HTMLLIElement, target: HTMLElement, state: RootState) {
	const interactive = isOrResidesInInteractiveElement(target, item);
	const locked = state.props.isLocked || item.dataset.isLocked === 'true';
	const disabled = state.props.isDisabled || item.getAttribute('aria-disabled') === 'true';

	// Non-main buttons on interactive elements retain their native behavior.
	if (e.button !== 0) {
		if (!interactive) e.preventDefault();
		return false;
	}
	if (disabled || (locked && !interactive)) {
		e.preventDefault();
		return false;
	}

	// Associated labels can focus the list item. Suppress that before
	// returning control to interactive children.
	if (target.matches('label[for]')) e.preventDefault();
	if (target.closest('.ssl-handle')) return true;
	if (interactive) return false;
	if (!getHandle(item)) return true;
	e.preventDefault();
	return false;
}

export function createPointer(rootState: RootState, drag: DragLifecycle, tracking: Tracking) {
	const { crossList } = rootState;
	let pointerSession: AbortController | null = null;
	let pointerId: PointerEvent['pointerId'] | null = null;
	let delayTimeoutId: ReturnType<typeof setTimeout> | null = null;

	async function handlePointerDown(e: PointerEvent) {
		const { ref } = rootState;
		const focusedRootState = rootState.focusedItem
			? rootState
			: crossList?.getPeerLists(rootState).find((l) => l.state.focusedItem)?.state;
		focusedRootState?.focusedItem?.blur();

		const target = e.target as HTMLElement;
		const currItem = target.closest<HTMLLIElement>('.ssl-item');
		if (!currItem) return;

		// Events fired inside a nested list bubble up to this one. Hand the gesture over to the list
		// that owns the item, but let a click landing in there still settle an ongoing drop.
		if (target.closest('.ssl-root') !== ref) {
			await drag.interrupt(e);
			return;
		}

		if (!canStartDrag(e, currItem, target, rootState)) return;

		// Blur the interactive element holding the focus inside the focused item,
		// so it doesn’t receive keystrokes during the pointer drag.
		const { activeElement } = document;
		if (focusedRootState?.focusedItem?.contains(activeElement))
			(activeElement as HTMLElement).blur();
		// Prevent focus from being set on the current <SortableList.Item>.
		e.preventDefault();

		if (focusedRootState && isKeyboardActive(focusedRootState.dragState)) await tick();
		await drag.interrupt(e);
		if (
			drag.destroyed ||
			rootState.dragState !== 'idle' ||
			delayTimeoutId !== null ||
			crossList?.isOtherDragActive(rootState) ||
			rootState.isNestedDragActive()
		)
			return;

		currItem.setPointerCapture(e.pointerId);
		pointerId = e.pointerId;

		rootState.pointer = { x: e.clientX, y: e.clientY };
		rootState.pointerOrigin = { x: e.clientX, y: e.clientY };

		tracking.resetOrigin();

		const delay = rootState.props.delay ?? 0;
		if (delay <= 0) await handlePointerDragStart(currItem);
		else {
			pointerSession = startPointerSession(pointerSession);
			const { signal } = pointerSession;
			document.addEventListener('pointermove', handlePointerMoveWithDelay, { signal });
			document.addEventListener('pointerup', cancelDelayedDrag, { signal });
			// Cancel pending delayed drags that end without a `pointerup` (touch interrupted by the browser
			// or the OS, capture lost on iOS when tapping without movement). Not canceling on those would
			// start a drag for a pointer that is already gone and leave the item stuck in `ptr-drag-starting`.
			document.addEventListener('pointercancel', cancelDelayedDrag, { signal });
			document.addEventListener('lostpointercapture', cancelDelayedDrag, { signal });
			delayTimeoutId = setTimeout(() => {
				delayTimeoutId = null;
				handlePointerDragStart(currItem);
			}, delay);
		}
	}

	async function handlePointerDragStart(currItem: HTMLLIElement) {
		pointerSession = startPointerSession(pointerSession);
		const { signal } = pointerSession;

		await drag.start('pointer', currItem, () => releaseCapture(currItem));
		if (signal.aborted) return;
		document.addEventListener('pointermove', handlePointerMove, { signal });
		document.addEventListener('pointerup', handlePointerUp, { signal });
		document.addEventListener('pointercancel', handlePointerCancel, { signal });
		// Provide a fallback for the `pointerup` event not firing on Webkit for iOS (tapping an item to
		// start dragging and releasing without movement). It can also fire before `pointerup` in Chromium
		// on macOS, causing valid drops to be canceled. Treating it as a drop instead means a genuine
		// capture loss will drop rather than cancel, but that is preferable to silently broken drops.
		document.addEventListener('lostpointercapture', handlePointerUp, { signal });
	}

	function handlePointerMove(e: PointerEvent) {
		if (isActivePointer(e, pointerId)) tracking.move(e);
	}

	function cancelDelayedDrag(e: PointerEvent) {
		if (delayTimeoutId === null || !isActivePointer(e, pointerId)) return;

		clearTimeout(delayTimeoutId);
		delayTimeoutId = null;
		pointerSession = endPointerSession(pointerSession);
		pointerId = null;
		rootState.pointer = null;
		rootState.pointerOrigin = null;
	}

	function handlePointerMoveWithDelay(e: PointerEvent) {
		if (delayTimeoutId === null || !isActivePointer(e, pointerId) || !rootState.pointerOrigin)
			return;

		const { clientX, clientY } = e;

		const THRESHOLD = 10;
		const deltaX = Math.abs(clientX - rootState.pointerOrigin.x);
		const deltaY = Math.abs(clientY - rootState.pointerOrigin.y);

		if (deltaX > THRESHOLD || deltaY > THRESHOLD) cancelDelayedDrag(e);
	}

	function handlePointerUp(e: PointerEvent) {
		if (isActivePointer(e, pointerId)) finish('ptr-drop');
	}

	function handlePointerCancel(e: PointerEvent) {
		if (isActivePointer(e, pointerId)) finish('ptr-cancel');
	}

	function finish(action: 'ptr-drop' | 'ptr-cancel') {
		pointerSession = endPointerSession(pointerSession);
		tracking.stopListening();
		if (rootState.draggedItem) drag.drop(rootState.draggedItem, action);
	}

	function releaseCapture(item: HTMLLIElement) {
		pointerSession = endPointerSession(pointerSession);
		if (pointerId !== null && item.hasPointerCapture(pointerId))
			item.releasePointerCapture(pointerId);
		pointerId = null;
	}

	function destroy() {
		if (delayTimeoutId !== null) clearTimeout(delayTimeoutId);
		pointerSession = endPointerSession(pointerSession);
	}

	return { handlePointerDown, cancel: () => finish('ptr-cancel'), destroy };
}
