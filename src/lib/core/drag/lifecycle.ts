import type { DropAction } from './phases.js';

export interface DragLifecycle {
	readonly destroyed: boolean;
	start(device: 'pointer' | 'keyboard', item: HTMLLIElement, release?: () => void): Promise<void>;
	drop(element: HTMLElement, action: DropAction): Promise<void>;
	interrupt(event: PointerEvent | KeyboardEvent): Promise<void>;
}
