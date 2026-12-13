import stageImage from '../../assets/auth/stage.jpg';
import { Logo } from '../../components/Logo';

/** The photograph and season statement beside the sign-in forms on wide screens. */
export function AuthShowcase() {
  return (
    <aside
      aria-label="Eventra showcase"
      className="border-ink-line bg-ink-deep relative hidden flex-col justify-between overflow-hidden border-r p-8 lg:col-span-6 lg:flex xl:col-span-7"
    >
      <img src={stageImage} alt="" className="absolute inset-0 size-full object-cover" />
      <div
        aria-hidden
        className="from-ink via-ink/40 to-ink/65 absolute inset-0 bg-gradient-to-t"
      />

      <Logo className="relative self-start" />

      <div className="animate-entrance relative flex max-w-xl flex-col gap-6">
        <p className="border-ink-line bg-ink/75 font-code inline-flex items-center gap-2 self-start rounded-full border px-4 py-1.5 text-xs leading-4 tracking-wider uppercase backdrop-blur-md">
          <span aria-hidden className="bg-lilac size-2 shrink-0 rounded-full" />
          Mumbai · Bengaluru · New Delhi · Jaipur
        </p>
        <h2 className="text-[52px] leading-[56px] tracking-[-1px] text-balance">
          Discover experiences. <em className="text-lilac font-normal">Make memories.</em>
        </h2>
        <p className="text-smoke text-lg leading-7 text-pretty">
          One pass to India’s finest concerts, design conferences, floodlit derbies, and intimate
          stage productions.
        </p>
      </div>
    </aside>
  );
}

/** The same photograph as a short banner, for screens without room for the panel. */
export function AuthBanner() {
  return (
    <aside
      aria-label="Current season"
      className="animate-entrance border-ink-line relative mt-6 mb-2 h-36 overflow-hidden rounded-lg border lg:hidden"
    >
      <img src={stageImage} alt="" className="size-full object-cover" />
      <div
        aria-hidden
        className="from-ink/90 via-ink/30 absolute inset-0 bg-gradient-to-t to-transparent"
      />
      <p className="eyebrow absolute inset-x-4 bottom-4">India Live Season 2027</p>
    </aside>
  );
}
