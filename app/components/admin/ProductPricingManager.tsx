"use client";

import { useRef, useState } from "react";

type Unit = "KG" | "QUINTAL" | "TONNE" | "BAG" | "PIECE";
const units: Unit[] = ["KG", "QUINTAL", "TONNE", "BAG", "PIECE"];
type Product = {
  id: string;
  name: string;
  unitPrice: string;
  dailyPrices?: Array<{ unit: string; unitPrice: string }>;
};
type PriceDraft = {
  prices: Record<string, Record<Unit, string>>;
  manualQuintal: Record<string, boolean>;
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function ProductPricingManager({
  products,
  initialPrices = {},
}: {
  products: Product[];
  initialPrices?: Record<string, Partial<Record<Unit, string>>>;
}) {
  const [date, setDate] = useState(today());
  const [prices, setPrices] = useState<Record<string, Record<Unit, string>>>(
    () =>
      Object.fromEntries(
        products.map((product) => [
          product.id,
          Object.fromEntries(
            units.map((unit) => {
              const initial = initialPrices[product.id] ?? {};
              const derivedQuintal = initial.KG ? (Number(initial.KG) * 100).toFixed(2) : "";
              return [
                unit,
                unit === "QUINTAL" && initial.QUINTAL === derivedQuintal
                  ? ""
                  : (initial[unit] ?? ""),
              ];
            }),
          ) as Record<Unit, string>,
        ]),
      ) as Record<string, Record<Unit, string>>,
  );
  const [manualQuintal, setManualQuintal] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      products.map((product) => {
        const initial = initialPrices[product.id] ?? {};
        const derivedQuintal = initial.KG ? (Number(initial.KG) * 100).toFixed(2) : "";
        return [product.id, Boolean(initial.QUINTAL && initial.QUINTAL !== derivedQuintal)];
      }),
    ),
  );
  const [drafts, setDrafts] = useState<Record<string, PriceDraft>>({});
  const [loadingDate, setLoadingDate] = useState(false);
  const [dateReady, setDateReady] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const priceRequestGeneration = useRef(0);
  const loadedDate = useRef(date);

  async function loadDate(nextDate: string) {
    const requestGeneration = ++priceRequestGeneration.current;
    const currentDraft = { prices, manualQuintal };
    if (loadedDate.current === date) {
      setDrafts((current) => ({ ...current, [date]: currentDraft }));
    }
    setDate(nextDate);
    setDateReady(false);
    setSaving(null);
    setLoadingDate(true);
    const cached = drafts[nextDate];
    if (cached) {
      setPrices(cached.prices);
      setManualQuintal(cached.manualQuintal);
      loadedDate.current = nextDate;
      setDateReady(true);
      setLoadingDate(false);
      return;
    }

    setMessage("");
    try {
      const response = await fetch(`/api/admin/products/prices?priceDate=${nextDate}`, {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Prices could not be loaded");
      const byProduct = new Map<string, Partial<Record<Unit, string>>>();
      for (const price of result.prices ?? []) {
        byProduct.set(price.productId, {
          ...byProduct.get(price.productId),
          [price.unit]: price.unitPrice,
        });
      }
      const nextPrices = Object.fromEntries(
        products.map((product) => {
          const initial = byProduct.get(product.id) ?? {};
          const derivedQuintal = initial.KG ? (Number(initial.KG) * 100).toFixed(2) : "";
          return [
            product.id,
            Object.fromEntries(
              units.map((unit) => [
                unit,
                unit === "QUINTAL" && initial.QUINTAL === derivedQuintal
                  ? ""
                  : (initial[unit] ?? ""),
              ]),
            ) as Record<Unit, string>,
          ];
        }),
      ) as Record<string, Record<Unit, string>>;
      const nextManual = Object.fromEntries(
        products.map((product) => {
          const initial = byProduct.get(product.id) ?? {};
          const derivedQuintal = initial.KG ? (Number(initial.KG) * 100).toFixed(2) : "";
          return [product.id, Boolean(initial.QUINTAL && initial.QUINTAL !== derivedQuintal)];
        }),
      );
      if (requestGeneration !== priceRequestGeneration.current) return;
      setPrices(nextPrices);
      setManualQuintal(nextManual);
      loadedDate.current = nextDate;
      setDateReady(true);
      setDrafts((current) => ({
        ...current,
        [nextDate]: { prices: nextPrices, manualQuintal: nextManual },
      }));
    } catch (error) {
      if (requestGeneration !== priceRequestGeneration.current) return;
      setDateReady(false);
      setMessage(error instanceof Error ? error.message : "Prices could not be loaded");
    } finally {
      if (requestGeneration === priceRequestGeneration.current) {
        setLoadingDate(false);
      }
    }
  }

  async function save(productId: string) {
    const saveDate = date;
    const requestGeneration = priceRequestGeneration.current;
    setSaving(productId);
    setMessage("");
    try {
      for (const unit of units) {
        if (unit === "QUINTAL" && !manualQuintal[productId]) {
          const response = await fetch(
            `/api/admin/products/prices?productId=${productId}&priceDate=${saveDate}&unit=QUINTAL`,
            { method: "DELETE" },
          );
          if (!response.ok) throw new Error("Price could not be saved");
          continue;
        }
        const unitPrice = prices[productId]?.[unit] ?? "";
        if (!unitPrice) continue;
        const response = await fetch("/api/admin/products/prices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, priceDate: saveDate, unit, unitPrice }),
        });
        if (!response.ok) throw new Error("Price could not be saved");
      }
      if (requestGeneration === priceRequestGeneration.current && saveDate === date) {
        setMessage("Prices saved.");
      }
    } catch (error) {
      if (requestGeneration === priceRequestGeneration.current && saveDate === date) {
        setMessage(error instanceof Error ? error.message : "Price could not be saved");
      }
    } finally {
      if (requestGeneration === priceRequestGeneration.current && saveDate === date) {
        setSaving(null);
      }
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-[#dce5df] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e7ede9] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#1f2c25]">Daily prices</h2>
          <p className="text-sm text-[#65736b]">
            Set the price brokers will see for each unit on the selected date.
          </p>
        </div>
        <label className="grid gap-1 text-sm font-semibold text-[#65736b]">
          Price date
          <input
            type="date"
            value={date}
            onChange={(event) => void loadDate(event.target.value)}
            className="px-3 py-2 text-[#1f2c25]"
          />
        </label>
      </div>
      <div className="divide-y divide-[#e7ede9]">
        {products.map((product) => (
          <div
            key={product.id}
            className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_8rem_8rem_auto] md:items-end"
          >
            <div>
              <p className="font-semibold text-[#1f2c25]">{product.name}</p>
              <p className="text-xs text-[#65736b]">Enter one or both unit prices</p>
            </div>
            {units.map((unit) => {
              const manual = prices[product.id]?.[unit] ?? "";
              const automatic =
                unit === "QUINTAL" && prices[product.id]?.KG
                  ? (Number(prices[product.id].KG) * 100).toFixed(2)
                  : "";
              return (
                <label key={unit} className="grid gap-1 text-xs font-semibold text-[#65736b]">
                  {unit}
                  {unit === "QUINTAL" && (
                    <span className="font-normal text-[#9aa69f]">Auto = KG × 100</span>
                  )}
                  <input
                    inputMode="decimal"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={manual || automatic}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (unit === "QUINTAL") {
                        setManualQuintal((current) => ({
                          ...current,
                          [product.id]: Boolean(value),
                        }));
                      }
                      setPrices((current) => ({
                        ...current,
                        [product.id]: { ...current[product.id], [unit]: value },
                      }));
                    }}
                    className="px-3 py-2 text-sm text-[#1f2c25]"
                  />
                </label>
              );
            })}
            <button
              type="button"
              onClick={() => void save(product.id)}
              disabled={saving === product.id || loadingDate || !dateReady}
              className="rounded-md bg-[#176b47] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {saving === product.id ? "Saving…" : "Save prices"}
            </button>
          </div>
        ))}
      </div>
      {message && (
        <p role="status" className="mt-3 text-sm font-semibold text-[#176b47]">
          {message}
        </p>
      )}
    </section>
  );
}
