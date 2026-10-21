export type Point = { x: number; y: number };
export type Viewport = Point & { scale: number };

export function viewportPoint(rect: { left: number; top: number; right: number }, point: Point, rotated: boolean): Point {
  return rotated ? { x: point.y - rect.top, y: rect.right - point.x } : { x: point.x - rect.left, y: point.y - rect.top };
}

// Conserva bajo los dedos el punto de la malla al ampliar y desplazar.
export function moveViewport(view: Viewport, from: Point, to: Point, scale: number): Viewport {
  const ratio = scale / view.scale;
  return { scale, x: to.x - (from.x - view.x) * ratio, y: to.y - (from.y - view.y) * ratio };
}

export function boundViewport(view: Viewport, width: number, height: number, canvasWidth: number, canvasHeight: number): Viewport {
  const bound = (position: number, available: number, content: number) => content <= available
    ? (available - content) / 2
    : Math.max(available - content, Math.min(0, position));
  return { ...view, x: bound(view.x, width, canvasWidth * view.scale), y: bound(view.y, height, canvasHeight * view.scale) };
}
