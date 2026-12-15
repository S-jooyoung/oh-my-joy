export function parseQuantity(text) {
  const value = Number(text);
  if (Number.isNaN(value)) throw new RangeError(`not a quantity: ${text}`);
  return value;
}
