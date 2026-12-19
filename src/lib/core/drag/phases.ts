export type DragPhase =
	| 'idle'
	| 'ptr-drag-starting'
	| 'ptr-dragging'
	| 'ptr-drop-starting'
	| 'ptr-dropping'
	| 'ptr-canceling'
	| 'ptr-removing'
	| 'kbd-drag-starting'
	| 'kbd-dragging'
	| 'kbd-dropping'
	| 'kbd-canceling';

export type DropAction = 'ptr-drop' | 'ptr-cancel' | 'kbd-drop' | 'kbd-cancel';

export function isPointerActive(phase: DragPhase) {
	return phase === 'ptr-drag-starting' || phase === 'ptr-dragging';
}

export function isKeyboardActive(phase: DragPhase) {
	return phase === 'kbd-drag-starting' || phase === 'kbd-dragging';
}
