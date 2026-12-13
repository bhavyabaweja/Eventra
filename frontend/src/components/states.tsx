import type { ReactNode } from 'react';
import { errorMessages } from '../api/client';

export function ErrorNotice({ error }: { error: unknown }) {
  return (
    <div role="alert" className="notice-error">
      {errorMessages(error).map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}

export function LoadFailed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <ErrorNotice error={error} />
      <button type="button" className="btn-outline" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-line flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center">
      <p className="font-display text-2xl font-bold">{title}</p>
      {children && <div className="text-muted flex flex-col items-center gap-4">{children}</div>}
    </div>
  );
}

export function Skeletons({ label, count = 6 }: { label: string; count?: number }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="border-line animate-pulse rounded-3xl border bg-white p-3">
            <div className="bg-line aspect-[4/3] rounded-2xl" />
            <div className="bg-line mt-4 h-5 w-2/3 rounded" />
            <div className="bg-line mt-3 h-4 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
