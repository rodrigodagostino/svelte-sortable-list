import type { SortableListRootState as RootState } from '#lib/states/index.js';
import type { ItemRect, RegistryList, SourceList, TargetList } from '#lib/types/index.js';
import { getItemRects } from '#lib/utils/data-extraction.js';

// All instances share the current drag. Group membership controls which lists can receive it.
class Registry {
	peerSnapshot: { list: RegistryList; key: string; rects: ItemRect[] } | null = null;
	lists: Record<string, RegistryList[]> = $state.raw({});
	sourceList: SourceList | null = $state.raw(null);
	targetList: TargetList | null = $state.raw(null);
	// Id of the item changing lists. The consumer takes it out of one list and puts it into the other
	// in the same update. While this is set, the item and its placeholder skip their out and in
	// transitions. The real item takes the placeholder’s place, and neither list resizes.
	crossingItemId: string | null = $state.raw(null);
}

export const registry = new Registry();

export function getGroupLists(group: string) {
	return registry.lists[group] ?? [];
}

export function getPeerLists(group: string, exclude: RootState) {
	return getGroupLists(group).filter((l) => l.state !== exclude);
}

export function getPeerItemRects(list: RegistryList): ItemRect[] {
	const { x, y, width, height } = list.ref.getBoundingClientRect();
	const key = `${x},${y},${width},${height},${list.ref.scrollLeft},${list.ref.scrollTop}`;
	if (registry.peerSnapshot?.list !== list || registry.peerSnapshot.key !== key)
		registry.peerSnapshot = { list, key, rects: getItemRects(list.ref) };

	return registry.peerSnapshot.rects;
}

export function registerList(group: string, state: RootState) {
	const list: RegistryList = {
		ref: state.ref!,
		group,
		state,
		get id() {
			return state.props.id ?? null;
		},
		get index() {
			return state.props.index ?? null;
		},
	};
	registry.lists = { ...registry.lists, [group]: [...getGroupLists(group), list] };

	return () => {
		if (registry.peerSnapshot?.list === list || registry.sourceList?.state === state)
			registry.peerSnapshot = null;
		if (registry.sourceList?.state === state) {
			registry.sourceList = null;
			registry.targetList = null;
		} else if (registry.targetList?.state === state) {
			registry.targetList = null;
		}

		const groupLists = getGroupLists(group).filter((l) => l !== list);
		const lists = { ...registry.lists };
		// Remove the group once it becomes empty.
		if (groupLists.length) lists[group] = groupLists;
		else delete lists[group];
		registry.lists = lists;
	};
}
