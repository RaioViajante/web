/**
 * The two-column project grids lower their second column by a shift. With an
 * even number of shown cards the last one is lowered, and the grid needs room
 * for its step below it (`data-last-lowered`, cards.css and pages.css).
 * Returns the attribute's value: present (`""`) or absent.
 */
export function lastLowered(shown: number): "" | undefined {
  return shown > 0 && shown % 2 === 0 ? "" : undefined;
}
