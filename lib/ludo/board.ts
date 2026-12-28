import { type Color, FINISHED, LAST_TRACK, START_INDEX, YARD } from './engine'

/** [row, col] for each of the 52 main-track squares, clockwise from red's start. */
export const TRACK: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
]

/** Home column squares (progress 51..55) for each colour. */
export const HOME_COLUMN: Record<Color, [number, number][]> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
}

/** Top-left [row, col] of each 6x6 yard. */
export const YARD_ORIGIN: Record<Color, [number, number]> = {
  red: [0, 0],
  green: [0, 9],
  yellow: [9, 9],
  blue: [9, 0],
}

const YARD_SLOTS: [number, number][] = [
  [2, 2], [2, 4], [4, 2], [4, 4],
]

const FINISH_CENTER: Record<Color, [number, number]> = {
  red: [7.5, 6.55],
  green: [6.55, 7.5],
  yellow: [7.5, 8.45],
  blue: [8.45, 7.5],
}

/** Centre point (in cell units: x = column, y = row) of a token. */
export function tokenPoint(color: Color, progress: number, tokenIndex: number): { x: number; y: number } {
  if (progress === YARD) {
    const [r0, c0] = YARD_ORIGIN[color]
    const [dr, dc] = YARD_SLOTS[tokenIndex]
    return { x: c0 + dc, y: r0 + dr }
  }
  if (progress === FINISHED) {
    const [y, x] = FINISH_CENTER[color]
    return { x, y }
  }
  if (progress > LAST_TRACK) {
    const [row, col] = HOME_COLUMN[color][progress - LAST_TRACK - 1]
    return { x: col + 0.5, y: row + 0.5 }
  }
  const [row, col] = TRACK[(START_INDEX[color] + progress) % 52]
  return { x: col + 0.5, y: row + 0.5 }
}

export const STAR_INDICES = new Set([8, 21, 34, 47])
