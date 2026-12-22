type StateProps = { title: string; description?: string };

export function LoadingState({ title = "Loading" }: StateProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="rounded-xl border border-slate-200 bg-white p-4 text-slate-600 sm:p-6"
    >
      <span className="sr-only">{title}</span>
      <div aria-hidden="true" className="space-y-3">
        <span className="block h-4 w-32 animate-pulse rounded bg-slate-200" />
        {[0, 1, 2].map((row) => (
          <span key={row} className="block h-12 animate-pulse rounded bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: StateProps) {
  return (
    <div
      role="status"
      className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center sm:p-8"
    >
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-2 text-sm text-slate-600">{description}</p>}
    </div>
  );
}

export function SuccessState({ title, description }: StateProps) {
  return (
    <div
      role="status"
      className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
    >
      <strong>{title}</strong>
      {description && <p className="mt-1 text-sm">{description}</p>}
    </div>
  );
}

export function WarningState({ title, description }: StateProps) {
  return (
    <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
      <strong>{title}</strong>
      {description && <p className="mt-1 text-sm">{description}</p>}
    </div>
  );
}

export function FailureState({ title, description }: StateProps) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-950">
      <strong>{title}</strong>
      {description && <p className="mt-1 text-sm">{description}</p>}
    </div>
  );
}
