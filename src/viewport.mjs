// Coordinates refer to bar centers. A fractional offset keeps pans and wheel
// gestures smooth without changing which historical quote the cursor points to.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const minBars = 12
export function zoomAround({ count, offset, length }, next, anchor = 1, movedTo = anchor) {
  const size = clamp(next, minBars, length)
  const travel = (count - size) * (1 - anchor) + (movedTo - anchor) * (size + 1.75)
  return {
    count: size,
    offset: clamp(offset + travel, 0, length - size),
  }
}
export function viewport(length, requested, past) {
  const count = clamp(requested, minBars, length)
  const offset = clamp(past, 0, length - count)
  const first = length - count - offset
  const start = Math.max(0, Math.ceil(first - 0.65))
  const end = Math.min(length, Math.floor(first + count + 1.1) + 1)
  return { count, offset, start, end, shift: start - first + 0.65 }
}
export function rescale({ center, span }, factor, anchor, ref) {
  const size = clamp(span * factor, ref * 0.0002, ref * 1.6)
  return { center: clamp(center + (span - size) * (0.5 - anchor), size / 2, 2.5 * ref), span: size }
}
