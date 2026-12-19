import { getContext, setContext } from 'svelte';
import { SortableListRootState, SortableListItemState } from './sortable-list.svelte.js';

const ROOT_KEY = Symbol('SortableList.RootState');
const ITEM_KEY = Symbol('SortableList.ItemState');

export function setSortableListRootState() {
	const parentRoot = getContext<SortableListRootState | undefined>(ROOT_KEY) ?? null;
	const parentItem = getContext<SortableListItemState | undefined>(ITEM_KEY) ?? null;
	const rootState = new SortableListRootState();
	rootState.parentRoot = parentRoot;
	rootState.parentItem = parentItem;
	if (parentRoot) parentRoot.childRoots = [...parentRoot.childRoots, rootState];
	if (parentItem) parentItem.childRoots = [...parentItem.childRoots, rootState];

	return setContext(ROOT_KEY, rootState);
}

export function unsetSortableListRootState(rootState: SortableListRootState) {
	const { parentRoot, parentItem } = rootState;
	if (parentRoot)
		parentRoot.childRoots = parentRoot.childRoots.filter((child) => child !== rootState);
	if (parentItem)
		parentItem.childRoots = parentItem.childRoots.filter((child) => child !== rootState);
}

export function getSortableListRootState() {
	return getContext<ReturnType<typeof setSortableListRootState>>(ROOT_KEY);
}

export function setSortableListItemState() {
	return setContext(ITEM_KEY, new SortableListItemState());
}

export function getSortableListItemState() {
	return getContext<ReturnType<typeof setSortableListItemState>>(ITEM_KEY);
}
