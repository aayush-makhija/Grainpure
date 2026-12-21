export type DispatchValidationItem = {
  orderItemId: string;
  quantity: number;
  unit: string;
  capturedUnit: string;
  pendingQuantity: string | number;
};

export function validateDispatchItems(items: DispatchValidationItem[]) {
  if (items.length === 0) throw new Error("DISPATCH_ITEMS_REQUIRED");
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.orderItemId)) throw new Error("DUPLICATE_DISPATCH_ITEM");
    ids.add(item.orderItemId);
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("DISPATCH_QUANTITY_INVALID");
    }
    if (item.unit !== item.capturedUnit) throw new Error("DISPATCH_UNIT_MISMATCH");
    const pending = Number(item.pendingQuantity);
    if (!Number.isSafeInteger(pending) || pending < 0) throw new Error("DISPATCH_BALANCE_INVALID");
    if (item.quantity > pending) throw new Error("DISPATCH_OVER_BALANCE");
  }
  return true;
}
