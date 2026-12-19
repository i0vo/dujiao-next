// custom: The selected cards determine quantity; a second click removes the card.
export function selectCardSecret(selected: number[], id: number, maximum: number | null = null): number[] {
  if (selected.includes(id)) return selected.filter(value => value !== id)
  return maximum === null || selected.length < maximum ? [...selected, id] : selected
}
