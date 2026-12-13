import gathering from '../../assets/landing/gathering.jpg';
import { Icon, type IconName } from '../../components/icons';
import { CONTAINER } from '../../components/layout-classes';
import { Kicker, Reveal } from './ui';

const STEPS: { title: string; icon: IconName; text: string }[] = [
  {
    title: 'Discover',
    icon: 'compass',
    text: 'Browse concerts, conferences, sports fixtures and stage productions, and narrow them by name, venue, category, date or price.',
  },
  {
    title: 'Book',
    icon: 'ticket',
    text: 'Sign in, choose how many tickets you want and see the total in rupees before you confirm. Your seats are reserved straight away.',
  },
  {
    title: 'Experience',
    icon: 'party',
    text: 'Keep the date, venue and total to hand in My bookings. Plans changed? Cancel before the event starts and your seats are released.',
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-label="How Eventra works"
      className="border-line scroll-mt-20 border-b py-16 md:py-24"
    >
      <div className={`${CONTAINER} grid items-start gap-8 lg:grid-cols-12 lg:gap-16`}>
        <Reveal className="flex flex-col gap-6 lg:col-span-5">
          <div>
            <Kicker>How Eventra Works</Kicker>
            <h2 className="text-3xl leading-[1.12] text-balance md:text-[52px]">
              From quiet curiosity to front-row energy.
            </h2>
          </div>
          <div className="border-line aspect-[4/3] overflow-hidden rounded-lg border">
            <img
              src={gathering}
              alt="Friends arriving together at an evening cultural gathering"
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
          <p className="font-code text-muted text-xs">
            Live seat counts · Upfront INR pricing · Cancel before the event starts
          </p>
        </Reveal>

        <ol className="divide-line border-line divide-y border-y lg:col-span-7">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <Reveal delay={index * 100}>
                <div className="group grid items-start gap-4 py-8 sm:grid-cols-12">
                  <div className="flex items-center gap-2 sm:col-span-4">
                    <Icon
                      name={step.icon}
                      className="text-violet-dark size-6 transition-transform duration-300 group-hover:scale-125"
                    />
                    <h3 className="text-[28px]">{step.title}</h3>
                  </div>
                  <p className="text-muted text-lg leading-7 text-pretty sm:col-span-8">
                    {step.text}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
