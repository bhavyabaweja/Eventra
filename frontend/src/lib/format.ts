/** Money is held as whole paise; show it in rupees. */
export function formatPrice(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export const rupeesToPaise = (rupees: string): number => Math.round(Number(rupees) * 100);

/** Dates are shown in the viewer's own time zone. */
export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const dayAndMonth = (iso: string) => {
  const date = new Date(iso);
  return {
    day: date.getDate(),
    month: date.toLocaleString('en-IN', { month: 'short' }),
  };
};

export const hasStarted = (startsAt: string): boolean => new Date(startsAt).getTime() <= Date.now();

/** The value a datetime-local input needs: the local wall-clock time of an instant. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
