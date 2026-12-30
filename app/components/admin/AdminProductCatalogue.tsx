"use client";

import { useState } from "react";
import { ProductPricingManager } from "./ProductPricingManager";

const units = ["KG", "QUINTAL", "TONNE", "BAG", "PIECE"] as const;
type Unit = (typeof units)[number];
type Product = {
  id: string;
  name: string;
  description: string | null;
  unitPrice: string;
  unit: Unit;
  active: boolean;
};
type InitialPrices = Record<string, Partial<Record<Unit, string>>>;

export function AdminProductCatalogue({
  initialProducts,
  initialPrices,
}: {
  initialProducts: Product[];
  initialPrices: InitialPrices;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [draft, setDraft] = useState({ name: "", unitPrice: "", unit: "KG" as Unit });
  const [edits, setEdits] = useState<Record<string, { name: string; unit: Unit }>>(() =>
    Object.fromEntries(
      initialProducts.map((product) => [product.id, { name: product.name, unit: product.unit }]),
    ),
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function createProduct(event: React.FormEvent) {
    event.preventDefault();
    setBusyId("create");
    setMessage("");
    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Product could not be created.");
    else {
      setProducts((current) => [result.product, ...current]);
      setEdits((current) => ({
        ...current,
        [result.product.id]: { name: result.product.name, unit: result.product.unit },
      }));
      setDraft({ name: "", unitPrice: "", unit: "KG" });
      setMessage("Product created.");
    }
    setBusyId(null);
  }

  async function updateProduct(product: Product) {
    setBusyId(product.id);
    setMessage("");
    const response = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(edits[product.id]),
    });
    const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Product could not be updated.");
    else {
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? result.product : item)),
      );
      setMessage("Product updated.");
    }
    setBusyId(null);
  }

  async function toggleProduct(product: Product) {
    setBusyId(product.id);
    setMessage("");
    const response = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !product.active }),
    });
    const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Product status could not be changed.");
    else {
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? result.product : item)),
      );
      setMessage(`${product.name} is now ${result.product.active ? "active" : "inactive"}.`);
    }
    setBusyId(null);
  }

  return (
    <>
      <section className="rounded-xl border border-[#dce5df] bg-white p-5 shadow-sm">
        <h3 className="font-bold text-[#1f2c25]">Add product</h3>
        <form
          onSubmit={(event) => void createProduct(event)}
          className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_9rem_auto] sm:items-end"
        >
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-[#65736b]">
            Name
            <input
              required
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className="px-3 py-2 text-sm normal-case"
            />
          </label>
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-[#65736b]">
            Unit
            <select
              value={draft.unit}
              onChange={(event) => setDraft({ ...draft, unit: event.target.value as Unit })}
              className="px-3 py-2 text-sm normal-case"
            >
              {units.map((unit) => (
                <option key={unit}>{unit}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-[#65736b]">
            Price
            <input
              required
              inputMode="decimal"
              pattern="^\d+(\.\d{1,2})?$"
              value={draft.unitPrice}
              onChange={(event) => setDraft({ ...draft, unitPrice: event.target.value })}
              className="px-3 py-2 text-sm normal-case"
            />
          </label>
          <button
            disabled={busyId === "create"}
            className="rounded-md bg-[#176b47] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {busyId === "create" ? "Creating…" : "Create product"}
          </button>
        </form>
      </section>
      <section className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white shadow-sm">
        <div className="border-b border-[#e7ede9] px-5 py-4 sm:px-6">
          <h3 className="font-bold text-[#1f2c25]">Product catalogue</h3>
          <p className="mt-1 text-sm text-[#65736b]">
            Products appear to Brokers when a price exists for their selected unit.
          </p>
        </div>
        <div className="divide-y divide-[#e7ede9]">
          {products.map((product) => {
            const edit = edits[product.id];
            const busy = busyId === product.id;
            return (
              <div
                key={product.id}
                className="grid gap-3 px-5 py-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_9rem_auto_auto] md:items-end"
              >
                <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-[#65736b]">
                  Name
                  <input
                    value={edit.name}
                    onChange={(event) =>
                      setEdits((current) => ({
                        ...current,
                        [product.id]: { ...current[product.id], name: event.target.value },
                      }))
                    }
                    className="px-3 py-2 text-sm normal-case"
                  />
                </label>
                <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-[#65736b]">
                  Unit
                  <select
                    value={edit.unit}
                    onChange={(event) =>
                      setEdits((current) => ({
                        ...current,
                        [product.id]: { ...current[product.id], unit: event.target.value as Unit },
                      }))
                    }
                    className="px-3 py-2 text-sm normal-case"
                  >
                    {units.map((unit) => (
                      <option key={unit}>{unit}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void updateProduct(product)}
                  className="rounded-md bg-[#176b47] px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void toggleProduct(product)}
                  className="rounded-md border border-[#dce5df] px-3 py-2 text-sm font-bold text-[#176b47] disabled:opacity-60"
                >
                  {product.active ? "Deactivate" : "Activate"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      {message && (
        <p role="status" className="text-sm font-semibold text-[#176b47]">
          {message}
        </p>
      )}
      <ProductPricingManager products={products} initialPrices={initialPrices} />
    </>
  );
}
