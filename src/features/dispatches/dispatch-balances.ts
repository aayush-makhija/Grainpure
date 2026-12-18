export function recalculatePendingQuantity(
  orderedQuantity: string | number,
  dispatchedQuantity: string | number,
) {
  const ordered = Number(orderedQuantity);
  const dispatched = Number(dispatchedQuantity);
  if (!Number.isFinite(ordered) || !Number.isFinite(dispatched))
    throw new Error("DISPATCH_BALANCE_INVALID");
  if (
    !Number.isSafeInteger(ordered) ||
    !Number.isSafeInteger(dispatched) ||
    ordered < 0 ||
    dispatched < 0
  ) {
    throw new Error("DISPATCH_BALANCE_INVALID");
  }
  if (dispatched > ordered) throw new Error("DISPATCH_BALANCE_INVALID");
  const pending = ordered - dispatched;
  return pending.toFixed(3);
}

export function isOrderFullyDispatched(pendingQuantities: Array<string | number>) {
  return (
    pendingQuantities.length > 0 && pendingQuantities.every((quantity) => Number(quantity) === 0)
  );
}

export function compareAndReservePending(pendingQuantity: string | number, quantity: number) {
  const pending = Number(pendingQuantity);
  if (!Number.isSafeInteger(pending) || pending < 0) throw new Error("DISPATCH_BALANCE_INVALID");
  if (!Number.isSafeInteger(quantity) || quantity <= 0)
    throw new Error("DISPATCH_QUANTITY_INVALID");
  if (quantity > pending) throw new Error("DISPATCH_OVER_BALANCE");
  return (pending - quantity).toFixed(3);
}
