import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	listProps: {
		direction: 'horizontal',
		hasWrapping: true,
	},
});
