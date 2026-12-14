import type { PageLoad } from './$types.js';
import { defaultRootProps } from '../fixtures.js';

export const load: PageLoad = ({ url }) => {
	const duration = Number(
		url.searchParams.get('duration') ?? defaultRootProps.transition?.duration ?? 320
	);
	return {
		listProps: {
			transition: { ...defaultRootProps.transition, duration },
		},
	};
};
