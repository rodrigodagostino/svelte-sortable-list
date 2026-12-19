import type { ScaleFlyMetrics } from '#lib/types/transitions.ts';

export function getMetrics(
	node: HTMLElement,
	axis: 'x' | 'y',
	known: Partial<ScaleFlyMetrics> = {}
): ScaleFlyMetrics {
	const style = getComputedStyle(node);
	const rect =
		known.width === undefined || known.height === undefined ? node.getBoundingClientRect() : null;
	const [start, end] = axis === 'y' ? (['Top', 'Bottom'] as const) : (['Left', 'Right'] as const);

	return {
		width: known.width ?? rect!.width,
		height: known.height ?? rect!.height,
		padding: known.padding ?? [
			parseFloat(style[`padding${start}`]),
			parseFloat(style[`padding${end}`]),
		],
		margin: known.margin ?? [
			parseFloat(style[`margin${start}`]),
			parseFloat(style[`margin${end}`]),
		],
		border: known.border ?? [
			parseFloat(style[`border${start}Width`]),
			parseFloat(style[`border${end}Width`]),
		],
		opacity: known.opacity ?? +style.opacity,
	};
}

export function getTransform(node: HTMLElement) {
	const { transform } = getComputedStyle(node);
	return transform === 'none' ? '' : transform;
}

export function splitCSSUnit(value: number | string): [number, string] {
	const split = typeof value === 'string' && value.match(/^\s*(-?[\d.]+)([^\s]*)\s*$/);
	return split ? [parseFloat(split[1]), split[2] || 'px'] : ([value, 'px'] as [number, string]);
}
