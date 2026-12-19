import type { CrossListModule } from '#lib/types/modules.js';
import { scaleFly } from './index.js';

export function cross(
	node: HTMLElement,
	crossList: CrossListModule | undefined,
	options: Parameters<typeof scaleFly>[1]
) {
	const isCrossing = () => crossList?.crossingItemId === node.dataset.itemId;
	if (isCrossing()) return {};
	const config = scaleFly(node, options);
	// Svelte can reuse the intro config for an outro that begins mid-intro.
	// Check the crossing item again each time a direction starts.
	return {
		...config,
		get duration() {
			return isCrossing() ? 0 : config.duration;
		},
	};
}
