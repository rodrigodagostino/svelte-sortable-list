import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	listProps: {
		transition: {
			duration: 0,
		},
	},
});
