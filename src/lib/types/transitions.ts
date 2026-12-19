import type { EasingFunction } from 'svelte/transition';

export interface ScaleFlyParams {
	/** Delay (in milliseconds). */
	delay?: number;
	/** Duration (in milliseconds). */
	duration?: number;
	/** Easing function. */
	easing?: EasingFunction;
	/** Axis. */
	axis?: 'x' | 'y';
	/** X position. */
	x?: number;
	/** Y position. */
	y?: number;
	/** Opacity. */
	opacity?: number;
	/** Precomputed box metrics. Any left out are read from the node. */
	metrics?: Partial<ScaleFlyMetrics>;
}

export interface ScaleFlyMetrics {
	/** Width of the element (in pixels). */
	width: number;
	/** Height of the element (in pixels). */
	height: number;
	/** Padding at the start and at the end of `axis` (in pixels). */
	padding: [number, number];
	/** Margin at the start and at the end of `axis` (in pixels). */
	margin: [number, number];
	/** Border width at the start and at the end of `axis` (in pixels). */
	border: [number, number];
	/** Opacity the element rests at. */
	opacity: number;
}
