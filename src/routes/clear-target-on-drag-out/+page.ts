import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	listProps: {
		canClearOnDragOut: true,
	},
});
