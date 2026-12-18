// custom: A single-card purchase switches directly; bulk purchases keep their quantity limit.
export function selectCardSecret(selected: number[], id: number, quantity: number): number[] {
  if (quantity === 1) return [id]
  if (selected.includes(id)) return selected.filter(value => value !== id)
  return selected.length < quantity ? [...selected, id] : selected
}
