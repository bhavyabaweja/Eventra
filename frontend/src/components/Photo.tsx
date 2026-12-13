/** Decorative photography over a gradient, so a slow or missing image never leaves a hole. */
export function Photo({ src, className = '' }: { src: string; className?: string }) {
  return (
    <div className={`from-ink-soft to-violet-dark overflow-hidden bg-gradient-to-br ${className}`}>
      <img
        src={src}
        alt=""
        loading="lazy"
        className="size-full object-cover"
        onError={(event) => (event.currentTarget.style.display = 'none')}
      />
    </div>
  );
}
