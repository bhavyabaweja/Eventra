/** Lets keyboard users jump past the navigation. Hidden until focused. */
export function SkipLink() {
  return (
    <a
      href="#content"
      className="bg-violet sr-only rounded-full px-5 py-3 text-sm font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
    >
      Skip to content
    </a>
  );
}
