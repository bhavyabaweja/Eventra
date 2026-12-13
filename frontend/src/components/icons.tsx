const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 5.8-1',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  music:
    'M9 18V5l10-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0M19 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0',
  podium: 'M9 21V10h6v11M3 21v-7h6M15 16h6v5M3 21h18M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  stadium: 'M3 9c0-2 4-3 9-3s9 1 9 3-4 3-9 3-9-1-9-3M3 9v9c0 2 4 3 9 3s9-1 9-3V9M8 12v8M16 12v8',
  theatre:
    'M3 4h11v7a5.5 5.5 0 0 1-11 0zM14 9h7v5a5 5 0 0 1-8.5 3.5M6 8h.01M11 8h.01M6.5 12q2 2 4 0',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M15.5 8.5l-2 5-5 2 2-5z',
  ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2',
  party: 'M4 20 9 8l7 7zM14 4v2M19 5l-2 2M18 11h2M12 8q0-2 2-2',
  brand: 'M4 6h16M4 12h11M4 18h16',
  back: 'M19 12H5M11 6l-6 6 6 6',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  eyeOff:
    'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4 4l16 16',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'size-4' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
