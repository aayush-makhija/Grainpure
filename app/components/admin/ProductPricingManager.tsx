"use client";

import { useState } from "react";

type Product = { id: string; name: string; unitPrice: string; dailyPrices?: Array<{ unit: string; unitPrice: string }> };

function today() { return new Date().toISOString().slice(0, 10); }

export function ProductPricingManager({ products, initialPrices = {} }: { products: Product[]; initialPrices?: Record<string, { KG?: string; QUINTAL?: string }> }) {
  const [date, setDate] = useState(today());
  const [prices, setPrices] = useState<Record<string, { KG: string; QUINTAL: string }>>(() =>
    Object.fromEntries(products.map((product) => [product.id, { KG: initialPrices[product.id]?.KG ?? "", QUINTAL: initialPrices[product.id]?.QUINTAL ?? "" }])),
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function save(productId: string) {
    setSaving(productId);
    setMessage("");
    try {
      for (const unit of ["KG", "QUINTAL"] as const) {
        const unitPrice = prices[productId]?.[unit] || (unit === "QUINTAL" && prices[productId]?.KG ? (Number(prices[productId].KG) * 100).toFixed(2) : "");
        if (!unitPrice) continue;
        const response = await fetch("/api/admin/products/prices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, priceDate: date, unit, unitPrice }),
        });
        if (!response.ok) throw new Error("Price could not be saved");
      }
      setMessage("Prices saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Price could not be saved");
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-[#dce5df] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e7ede9] pb-4">
        <div><h2 className="text-lg font-bold text-[#1f2c25]">Daily prices</h2><p className="text-sm text-[#65736b]">Set the price brokers will see for each unit on the selected date.</p></div>
        <label className="grid gap-1 text-sm font-semibold text-[#65736b]">Price date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="px-3 py-2 text-[#1f2c25]" /></label>
      </div>
      <div className="divide-y divide-[#e7ede9]">
        {products.map((product) => (
          <div key={product.id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_8rem_8rem_auto] md:items-end">
            <div><p className="font-semibold text-[#1f2c25]">{product.name}</p><p className="text-xs text-[#65736b]">Enter one or both unit prices</p></div>
            {(["KG", "QUINTAL"] as const).map((unit) => { const manual = prices[product.id]?.[unit] ?? ""; const automatic = unit === "QUINTAL" && prices[product.id]?.KG ? (Number(prices[product.id].KG) * 100).toFixed(2) : ""; return <label key={unit} className="grid gap-1 text-xs font-semibold text-[#65736b]">{unit}{unit === "QUINTAL" && <span className="font-normal text-[#9aa69f]">Auto = KG × 100</span>}<input inputMode="decimal" type="number" min="0" step="0.01" placeholder="0.00" value={manual || automatic} onChange={(event) => setPrices((current) => ({ ...current, [product.id]: { ...current[product.id], [unit]: event.target.value } }))} className="px-3 py-2 text-sm text-[#1f2c25]" /></label>; })}
            <button type="button" onClick={() => void save(product.id)} disabled={saving === product.id} className="rounded-md bg-[#176b47] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving === product.id ? "Saving…" : "Save prices"}</button>
          </div>
        ))}
      </div>
      {message && <p role="status" className="mt-3 text-sm font-semibold text-[#176b47]">{message}</p>}
    </section>
  );
}
