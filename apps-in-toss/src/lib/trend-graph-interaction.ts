type GraphPointPosition = {
  x: number;
};

export function findNearestGraphPointIndex(
  points: readonly GraphPointPosition[],
  targetX: number,
): number | null {
  if (points.length === 0 || !Number.isFinite(targetX)) return null;

  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  points.forEach((point, index) => {
    const distance = Math.abs(point.x - targetX);
    if (distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  });

  return nearestIndex;
}
