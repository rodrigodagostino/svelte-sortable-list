import { tick } from 'svelte';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
import {
	afterPaint,
	getDropAnimations,
	getFixedOrigin,
	getIndex,
	getItemRects,
	removeFixedOriginProbe,
	restoreFocus,
} from '#lib/utils/index.js';
import { dragStartEvent, dropEvent } from './events.js';
import type { DropAction } from './phases.js';
import type { Tracking } from './tracking.svelte.js';

export type DragLifecycle = ReturnType<typeof createDragLifecycle>;

export function createDragLifecycle(state: RootState, tracking: Tracking) {
	const { crossList } = state;
	let destroyed = false;
	let dropping = false;
	let releasePointer: (() => void) | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let cancelPaint: (() => void) | undefined;

	async function start(device: 'pointer' | 'keyboard', item: HTMLLIElement, release?: () => void) {
		releasePointer = release;
		state.draggedItem = item;
		const index = getIndex(item);
		state.itemRects = getItemRects(state.ref!);
		state.fixedOrigin = getFixedOrigin(state.ref!);
		if (device === 'keyboard') tracking.resetOrigin();
		tracking.listen();

		await tick();
		if (destroyed) return;
		state.dragState = device === 'pointer' ? 'ptr-drag-starting' : 'kbd-drag-starting';
		crossList?.start(state, item);
		state.props.ondragstart?.(dragStartEvent(state, device, item, index));
	}

	async function drop(element: HTMLElement, action: DropAction) {
		if (destroyed || !state.draggedItem || dropping) return;
		dropping = true;
		tracking.stopFrames();

		// Release the peer before rendering the return to the original position.
		const canceled = action === 'ptr-cancel' || action === 'kbd-cancel';
		if (canceled && crossList) crossList.targetList = null;
		const removing =
			action === 'ptr-drop' && !state.isWithinBounds && state.props.canRemoveOnDropOut;
		if (removing) state.targetItem = null;

		await tick();
		if (destroyed) return;
		const duration = state.props.transition!.duration!;
		if (canceled) {
			state.targetItem = state.draggedItem;
			if (action === 'ptr-cancel') state.isWithinBounds = true;
			state.dragState = action === 'ptr-cancel' ? 'ptr-canceling' : 'kbd-canceling';
		} else if (action === 'kbd-drop') {
			state.dragState = 'kbd-dropping';
		} else {
			state.dragState = removing
				? 'ptr-removing'
				: duration > 0
					? 'ptr-drop-starting'
					: 'ptr-dropping';
		}

		const draggedIndex = getIndex(state.draggedItem);
		const targetIndex = state.targetItem ? getIndex(state.targetItem) : null;
		const finalize = () => finalizeDrop(element, action, draggedIndex, targetIndex);

		// Paint the initial pointer transform before animating it back to zero.
		if (action === 'ptr-drop' && duration > 0) {
			cancelPaint = afterPaint(duration, async () => {
				if (state.dragState === 'ptr-drop-starting') {
					await tick();
					if (destroyed) return;
					state.dragState = 'ptr-dropping';
				}
				finalize();
			});
		} else finalize();
	}

	function finalizeDrop(
		element: HTMLElement,
		action: DropAction,
		draggedIndex: number,
		targetIndex: number | null
	) {
		if (destroyed) return;
		state.props.ondrop?.(dropEvent(state, action, draggedIndex, targetIndex));
		if (destroyed) return;
		const duration = state.props.transition!.duration!;
		const dropDuration = Math.max(
			duration,
			crossList?.targetList?.state.props.transition?.duration ?? 0
		);
		if (!dropDuration) {
			end(action);
			return;
		}

		state.interruptDropTransition = async () => {
			clearTransition();
			getDropAnimations(element, state.ref!, crossList).forEach((animation) => animation.finish());
			await end(action);
		};

		function startTimer() {
			const TRANSITION_END_BUFFER = 32; // ~2 frames
			timer = setTimeout(() => end(action), dropDuration + TRANSITION_END_BUFFER);
		}
		if (action === 'ptr-drop' && duration > 0) startTimer();
		else cancelPaint = afterPaint(dropDuration, startTimer);
	}

	function clearTransition() {
		state.interruptDropTransition = null;
		clearTimeout(timer);
		timer = undefined;
		cancelPaint?.();
		cancelPaint = undefined;
	}

	async function end(action: DropAction) {
		if (destroyed || !state.draggedItem || !dropping) return;
		dropping = false;
		clearTransition();
		tracking.stopListening();

		// Capture peer fields before end() clears them. A keyed reorder can also
		// lose focus, so remember it before the consumer updates its items.
		const event = dropEvent(state, action);
		const { activeElement } = document;
		const focusedElement = state.ref!.contains(activeElement) ? activeElement : null;
		state.visibleRange = null;
		crossList?.end(state, event.isCanceled);
		state.dragState = 'idle';
		removeFixedOriginProbe(state.ref!);
		state.props.ondragend?.(event);

		releasePointer?.();
		releasePointer = undefined;
		state.pointer = null;
		state.pointerOrigin = null;
		state.draggedItem = null;
		state.targetItem = null;
		state.itemRects = null;
		state.isWithinBounds = true;

		await tick();
		if (!destroyed) restoreFocus(focusedElement, crossList?.crossingItemId ?? null);
	}

	async function interrupt(e: PointerEvent | KeyboardEvent) {
		const pending =
			state.interruptDropTransition ??
			crossList?.getPeerLists(state).find((peer) => peer.state.interruptDropTransition)?.state
				.interruptDropTransition;
		if (!pending) return;
		e.preventDefault();
		// The next interaction needs the updated item positions and restored focus.
		await pending();
	}

	function destroy() {
		destroyed = true;
		clearTransition();
		tracking.stopFrames();
		tracking.stopListening();
		releasePointer?.();
		releasePointer = undefined;
		if (state.ref) removeFixedOriginProbe(state.ref);
	}

	return {
		start,
		drop,
		interrupt,
		destroy,
		get destroyed() {
			return destroyed;
		},
	};
}
