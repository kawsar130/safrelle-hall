/** The cart badge's name, also announced by the app's status region when the count changes. */
export const cartLabel = (count: number): string => `Cart, ${count} ${count === 1 ? 'item' : 'items'}`
