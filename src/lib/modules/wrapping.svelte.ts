import { untrack } from 'svelte';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
import type { ItemRect, WrappingModule } from '#lib/types/index.js';
import {
	getCollidingItemRect,
	getIndex,
	getItemRectWithOffset,
	getPlaceholder,
	sortItems,
} from '#lib/utils/index.js';

function measure(element: HTMLLIElement) {
	return element.getBoundingClientRect();
}

// Each visual slot still represents its original target index for drop events.
function getSlotRects(
	rects: DOMRect[],
	itemRects: ItemRect[],
	scrollOffset: RootState['scrollOffset']
) {
	return rects.map((rect, index) => {
		const { ref, id } = itemRects[index];
		return Object.assign(getItemRectWithOffset(rect, scrollOffset), { ref, id, index });
	});
}

function cancelAnimations(animations: Animation[]) {
	for (const animation of animations) animation.cancel();
	animations.length = 0;
}

function animateItems(
	state: RootState,
	elements: HTMLLIElement[],
	before: DOMRect[],
	after: DOMRect[],
	placeholderIndex: number
) {
	const animations: Animation[] = [];
	const range = state.visibleRange;
	before.forEach((start, index) => {
		if (range && index !== placeholderIndex && (index < range.first || index > range.last)) return;
		const x = start.x - after[index].x;
		const y = start.y - after[index].y;
		if (!x && !y) return;

		animations.push(
			elements[index].animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
				duration: state.props.transition!.duration,
				easing: 'ease',
			})
		);
	});
	return animations;
}

function reflow(
	state: RootState,
	elements: HTMLLIElement[],
	from: number,
	to: number,
	animations: Animation[]
) {
	const sorted = sortItems(elements, from, to);
	// Capture in-flight positions before interrupting an earlier move.
	const before = state.props.transition!.duration ? sorted.map(measure) : [];
	cancelAnimations(animations);

	// Let flexbox reflow every row without changing the DOM order used by keyboard navigation.
	sorted.forEach((element, index) => (element.style.order = String(index)));
	const after = sorted.map(measure);
	const slots = getSlotRects(after, state.itemRects!, state.scrollOffset);
	const blocked = state.isPointerDrag
		? getCollidingItemRect(
				getItemRectWithOffset(measure(state.draggedItem!), state.scrollOffset),
				slots
			)
		: undefined;

	return { slots, blocked, animations: animateItems(state, sorted, before, after, to) };
}

export function wrapping(): WrappingModule {
	return {
		kind: 'wrapping',

		register(state) {
			const enabled = $derived(state.isWrapping);
			let placeholderRect = $state.raw<ItemRect | null>(null);
			let slots: ItemRect[] | undefined;
			let blocked: ItemRect | undefined;

			$effect(() => {
				if (!enabled) return;
				const { draggedItem, itemRects, ref } = state;
				if (!draggedItem || !itemRects || !ref) return;

				const placeholder = getPlaceholder(ref);
				if (!placeholder) return;
				const from = getIndex(draggedItem);
				const elements = itemRects.map(({ ref }) => (ref === draggedItem ? placeholder : ref));
				const orders = elements.map((element) => element.style.order);
				let animations: Animation[] = [];
				let previous = from;

				$effect(() => {
					const target = state.crossList?.targetList ? null : state.targetItem;
					const to = target ? getIndex(target) : from;
					if (to === previous) return;
					previous = to;
					const preview = untrack(() => reflow(state, elements, from, to, animations));
					slots = preview.slots;
					placeholderRect = slots[to];
					blocked = preview.blocked;
					animations = preview.animations;
				});

				return () => {
					cancelAnimations(animations);
					elements.forEach((element, index) => (element.style.order = orders[index]));
					placeholderRect = null;
					slots = undefined;
					blocked = undefined;
				};
			});

			return {
				get placeholderRect() {
					return placeholderRect;
				},
				getTarget(draggedRect, itemRects) {
					const hit = getCollidingItemRect(draggedRect, slots ?? itemRects);
					// Reflow alone can put a different slot under a stationary pointer.
					if (blocked && hit === blocked) return state.targetItem;
					blocked = undefined;
					return hit?.ref ?? null;
				},
			};
		},
	};
}
