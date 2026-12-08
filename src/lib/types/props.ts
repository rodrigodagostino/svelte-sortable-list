import type { Snippet } from 'svelte';
import type { AriaAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { TransitionConfig } from 'svelte/transition';
import type { SortableListAnnouncements as Announcements } from './accessibility.js';
import type {
	MountedEvent,
	DragStartEvent,
	DragEvent,
	DropEvent,
	DragEndEvent,
	DestroyedEvent,
} from './events.js';
import type { AutoScrollModule, SortableListModule } from './modules.js';

interface SortableListRootBaseProps extends Pick<
	AriaAttributes & {
		'aria-description'?: string | undefined | null;
	},
	'aria-label' | 'aria-labelledby' | 'aria-description' | 'aria-describedby'
> {
	/** Reference to the list element. `[$bindable]` */
	ref?: HTMLUListElement | null;
	/** Separation between items (in pixels). Default: `12`. */
	gap?: number;
	/** Orientation in which items will be arranged. Default: `vertical`. */
	direction?: 'vertical' | 'horizontal';
	/** Time before the drag operation starts (in milliseconds). Can help prevent accidental dragging. Default: `0`. */
	delay?: number;
	/** Controls the animation played when an item is dropped, translated, added and removed. Omitted fields fall back to their defaults. */
	transition?: {
		/** Time the transition takes to complete (in milliseconds). Assign it a value of `0` to disable animations and transition instantly. Default: `320`. */
		duration?: number;
		/** Rate at which the item’s transition progresses over the duration. Accepts any value valid for the CSS `transition-timing-function` property. Currently it only affects the dragged item drop transition. Default: `cubic-bezier(0.2, 1, 0.1, 1)`. */
		easing?:
			| 'ease'
			| 'ease-in'
			| 'ease-out'
			| 'ease-in-out'
			| 'linear'
			| 'step-start'
			| 'step-end'
			| string;
	};
	/** If `true`, items can wrap onto multiple lines. Default: `false`. */
	hasWrapping?: boolean;
	/** Prevents the dragged item from moving away from the main axis. Default: `false`. */
	hasLockedAxis?: boolean;
	/** Items will only be draggable inside the list limits. Default: `false`. */
	hasBounds?: boolean;
	/** The target item will be cleared when the dragged item (by a pointing device) does not collide with any of the items in the list. Default: `false`. */
	canClearOnDragOut?: boolean;
	/** Items will be removed when dragged and dropped outside of the list bounds. Default: `false`. */
	canRemoveOnDropOut?: boolean;
	/** Allows items to be focused, but prevents them from being dragged. Interactive elements inside will operate normally. Default: `false`. */
	isLocked?: boolean;
	/** Allows items to be focused, but prevents them from being dragged and dims their appearance. Interactive elements inside will be disabled. Default: `false`. */
	isDisabled?: boolean;
	/** Opt-in features. Read once at mount. Default: no modules. */
	modules?: SortableListModule[];
	/** The announcements to be read out by the screen reader during drag and drop operations. Default: built-in drag and drop announcements. */
	announcements?: Announcements;
	/** Content to be rendered inside the list. Default: a message explaining how to add list items. */
	children?: Snippet;
	/** Callback fired when the component is mounted. Default: `undefined`. */
	onmounted?: (event: MountedEvent) => void;
	/** Callback fired when an item starts to be dragged by a pointer device or a keyboard. Default: `undefined`. */
	ondragstart?: (event: DragStartEvent) => void;
	/** Callback fired when a dragged item is moved around by a pointer device or a keyboard (fires once per animation frame while the pointer moves, and once per key press). Default: `undefined`. */
	ondrag?: (event: DragEvent) => void;
	/** Callback fired when a dragged item is released by a pointer device or a keyboard. Default: `undefined`. */
	ondrop?: (event: DropEvent) => void;
	/** Callback fired when a dragged item reaches its destination after being released. Default: `undefined`. */
	ondragend?: (event: DragEndEvent) => void;
	/** Callback fired when the component is destroyed. Default: `undefined`. */
	ondestroyed?: (event: DestroyedEvent) => void;
}

interface SortableListRootAutoScrollProps extends SortableListRootBaseProps {
	/** Opt-in features. Read once at mount. Default: no modules. */
	modules?: AutoScrollModule[];
	/** Unique identifier for each list. Default: `undefined`. */
	id?: string;
	/** Position of the list in the group. Default: `undefined`. */
	index?: number;
}

interface SortableListRootCrossListProps extends SortableListRootBaseProps {
	/** Opt-in features. Read once at mount. */
	modules: SortableListModule[];
	/** Unique identifier for each list. */
	id: string;
	/** Position of the list in the group. */
	index: number;
}

export type SortableListRootProps =
	SortableListRootAutoScrollProps | SortableListRootCrossListProps;

export interface SortableListItemProps extends Pick<
	AriaAttributes,
	'aria-label' | 'aria-labelledby'
> {
	/** Reference to the item element. `[$bindable]` Default: `null`. */
	ref?: HTMLLIElement | null;
	/** Unique identifier for each item. */
	id: string;
	/** Position of the item in the list. */
	index: number;
	/** If `true`, will prevent the item from being dragged. Default: `false`. The parent list can also lock the item. */
	isLocked?: boolean;
	/** If `true`, will prevent the item from being dragged and dim its appearance. Default: `false`. The parent list can also disable the item. */
	isDisabled?: boolean;
	/** Animation played when the item is added to the list. Default: the built-in `scaleFly` transition, using the list’s orientation and transition duration. */
	transitionIn?: (
		node: HTMLElement,
		params?: Record<string, unknown> | undefined
	) => TransitionConfig;
	/** Animation played when the item is removed from the list. Default: the built-in `scaleFly` transition, using the list’s orientation and transition duration. */
	transitionOut?: (
		node: HTMLElement,
		params?: Record<string, unknown> | undefined
	) => TransitionConfig;
	/** Content to be rendered inside the item. Default: no content. */
	children?: Snippet;
}

export interface SortableListPlaceholderProps {
	/** Reference to the placeholder element. `[$bindable]` Default: `null`. */
	ref?: HTMLLIElement | null;
	/** Unique identifier of the item being replaced by the placeholder. */
	id: string;
	/** Position of the placeholder in the list. */
	index: number;
}

export interface SortableListHandleProps {
	/** Reference to the handle element. `[$bindable]` Default: `null`. */
	ref?: HTMLSpanElement | null;
	/** Content to be rendered inside the handle. Default: the `grip-vertical` icon. */
	children?: Snippet;
}

export interface SortableListRemoverProps extends HTMLButtonAttributes {
	/** Reference to the remove element. `[$bindable]` Default: `null`. */
	ref?: HTMLButtonElement | null;
	/** Content to be rendered inside the remover button. Default: the `x` icon. */
	children?: Snippet;
}

export interface SortableListIconProps {
	/** Name of the icon to display. */
	name: 'grip-vertical' | 'grip-top-right' | 'x';
}
