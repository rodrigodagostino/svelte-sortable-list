import { createContext } from 'svelte';
import type { SortableListRootProps } from '#lib/types/index.js';

export const [getLayoutState, setLayoutState] = createContext<{
	readonly props: SortableListRootProps;
}>();
