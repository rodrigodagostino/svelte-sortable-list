import { untrack } from 'svelte';
import type { SortableListRootState as RootState } from '#lib/states/index.js';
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

// Let flexbox lay out the whole preview, including rows outside the moved range.
// CSS order leaves the DOM order (and therefore keyboard navigation) intact.
export function createWrappingPreview(state: RootState) {
	const enabled = $derived(state.isWrapping);
	$effect(() => {
		if (!enabled) return;
		const { draggedItem, itemRects, ref } = state;
		if (!draggedItem || !itemRects || !ref) return;

		const placeholder = getPlaceholder(ref);
		if (!placeholder) return;
		const from = getIndex(draggedItem);
		const elements = itemRects.map((item) => (item.ref === draggedItem ? placeholder : item.ref));
		const orders = elements.map((element) => element.style.order);
		const animations: Animation[] = [];
		let previous = from;

		function cancelAnimations() {
			for (const animation of animations) animation.cancel();
			animations.length = 0;
		}

		const reflow = (to: number) => {
			const duration = state.props.transition!.duration!;
			const sorted = sortItems(elements, from, to);
			// Capture in-flight positions before interrupting an earlier move.
			const before = duration ? sorted.map(measure) : [];
			cancelAnimations();
			sorted.forEach((element, index) => (element.style.order = String(index)));

			// Each visual slot still represents its original destination index for drop events.
			const rects = sorted.map(measure);
			const slots = rects.map((rect, index) => {
				const { ref, id } = itemRects[index];
				return Object.assign(getItemRectWithOffset(rect, state.scrollOffset), { ref, id, index });
			});
			state.wrappedPreview = {
				slots,
				placeholderRect: slots[to],
				// Reflow alone can put a different slot under a stationary pointer.
				blocked: state.isPointerDrag
					? getCollidingItemRect(
							getItemRectWithOffset(measure(draggedItem), state.scrollOffset),
							slots
						)
					: undefined,
			};

			before.forEach((start, index) => {
				const x = start.x - rects[index].x;
				const y = start.y - rects[index].y;
				if (!x && !y) return;
				const range = state.visibleRange;
				if (range && sorted[index] !== placeholder && (index < range.first || index > range.last))
					return;
				animations.push(
					sorted[index].animate(
						[{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
						{ duration, easing: 'ease' }
					)
				);
			});
		};

		$effect(() => {
			const target = state.crossList?.targetList ? null : state.targetItem;
			const to = target ? getIndex(target) : from;
			if (to === previous) return;
			previous = to;
			untrack(() => reflow(to));
		});

		return () => {
			cancelAnimations();
			elements.forEach((element, index) => (element.style.order = orders[index]));
			state.wrappedPreview = null;
		};
	});
}
