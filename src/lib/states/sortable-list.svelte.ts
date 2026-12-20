import type { DragPhase } from '#lib/core/drag/phases.js';
import type {
	CrossListModule,
	SortableListRootProps as RootProps,
	SortableListItemProps as ItemProps,
	ItemRect,
} from '#lib/types/index.js';

export class SortableListRootState {
	/* Configuration and list membership */
	ref: HTMLUListElement | null = $state.raw(null);
	props: RootProps = $state.raw({});
	crossList: CrossListModule | undefined = undefined;
	isSource: boolean = $state(false);
	isTarget: boolean = $state(false);
	isRTL: boolean = $state(false);

	/* Interaction */
	dragState: DragPhase = $state('idle');
	draggedItem: HTMLLIElement | null = $state(null);
	targetItem: HTMLLIElement | null = $state(null);
	focusedItem: HTMLLIElement | null = $state(null);
	get isPointerDrag() {
		return this.dragState.startsWith('ptr');
	}
	get isKeyboardDrag() {
		return this.dragState.startsWith('kbd');
	}
	get isWrapping() {
		return this.props.hasWrapping && this.props.direction === 'horizontal';
	}

	/* Geometry measured during the drag */
	rect: DOMRect | null = null;
	itemRects: ItemRect[] | null = $state.raw(null);
	pointer: { x: number; y: number } | null = $state.raw(null);
	pointerOrigin: { x: number; y: number } | null = $state.raw(null);
	fixedOrigin: { x: number; y: number } | null = $state.raw(null);
	isWithinBounds: boolean = $state(true);
	scrollOffset: { left: number; top: number } = $state.raw({ left: 0, top: 0 });
	visibleRange: { first: number; last: number } | null = null;
	wrappedPreview: { slots: ItemRect[]; placeholderRect: ItemRect; blocked?: ItemRect } | null =
		$state.raw(null);
	// Peer lists use these to finish a drop before handling the next input.
	handleKeyDown: ((e: KeyboardEvent, target: HTMLElement) => Promise<void>) | null =
		$state.raw(null);
	interruptDropTransition: (() => Promise<void>) | null = $state.raw(null);

	/* Nested lists */
	parentRoot: SortableListRootState | null = null;
	parentItem: SortableListItemState | null = null;
	childRoots: SortableListRootState[] = $state.raw([]);
	isNestedDragActive(): boolean {
		for (let root = this.parentRoot; root; root = root.parentRoot)
			if (root.dragState !== 'idle') return true;

		function isChildDragActive(root: SortableListRootState): boolean {
			return root.childRoots.some(
				(child) => child.dragState !== 'idle' || isChildDragActive(child)
			);
		}

		return isChildDragActive(this);
	}
}

export class SortableListItemState {
	props: Partial<ItemProps> = $state.raw({});

	/* Nested lists */
	childRoots: SortableListRootState[] = $state.raw([]);
}
