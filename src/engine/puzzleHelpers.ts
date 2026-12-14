export type PipeShape = 'I' | 'L' | 'T';

export interface PipeCell {
  shape: PipeShape;
  rot: number; // 0..3
}

// Directions: 0=Up, 1=Right, 2=Down, 3=Left
export function getPorts(cell: PipeCell): boolean[] {
  const base: boolean[] =
    cell.shape === 'I'
      ? [false, true, false, true]
      : cell.shape === 'L'
      ? [true, true, false, false]
      : [true, true, false, true];
  const out = [false, false, false, false];
  for (let d = 0; d < 4; d++) {
    out[(d + cell.rot) % 4] = base[d];
  }
  return out;
}

export function isCircuitPowered(grid: PipeCell[][]): boolean {
  if (!getPorts(grid[0][0])[3]) return false;
  const visited = new Set<string>(['0,0']);
  const queue: Array<[number, number]> = [[0, 0]];
  const dirs: Array<[number, number, number, number]> = [
    [-1, 0, 0, 2],
    [0, 1, 1, 3],
    [1, 0, 2, 0],
    [0, -1, 3, 1],
  ];
  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if (r === 2 && c === 2 && getPorts(grid[r][c])[1]) {
      return true;
    }
    const ports = getPorts(grid[r][c]);
    for (const [dr, dc, myDir, oppDir] of dirs) {
      if (!ports[myDir]) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      if (getPorts(grid[nr][nc])[oppDir]) {
        visited.add(key);
        queue.push([nr, nc]);
      }
    }
  }
  return false;
}

export const INITIAL_CIRCUIT: PipeCell[][] = [
  [
    { shape: 'I', rot: 1 },
    { shape: 'L', rot: 0 },
    { shape: 'L', rot: 3 },
  ],
  [
    { shape: 'L', rot: 1 },
    { shape: 'T', rot: 2 },
    { shape: 'I', rot: 0 },
  ],
  [
    { shape: 'I', rot: 1 },
    { shape: 'L', rot: 2 },
    { shape: 'I', rot: 1 },
  ],
];
