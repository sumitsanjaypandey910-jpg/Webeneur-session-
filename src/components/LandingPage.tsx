import { useState } from 'react';
import { ArrowRight, Check, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ImageWithFallback } from './ImageWithFallback';
import { LeadCaptureForm } from './LeadCaptureForm';

const HERO_IMAGE = '/src/assets/images/hero_posture_session_1798643757746.jpg';
const FINE_MOTOR_IMAGE = '/src/assets/images/learn_fine_motor_1798643759749.jpg';
const POSTURE_IMAGE = '/src/assets/images/learn_posture_1798643757999.jpg';
const EXPERT_IMAGE = '/assets/aistudio/IMG-20261224-WA0001_9e36b43d.jpg';
const TAKEAWAY_IMAGE = '/src/assets/images/takeaway_home_kit_1798643760799.jpg';

const FINE_MOTOR_ITEMS = [
  'Threading beads',
  'Play dough & clay rolling',
  'Buttoning & zipping',
  'Tweezers & clothespins',
];

const POSTURE_ITEMS = [
  'Healthy sitting habits',
  'Screen-time posture awareness',
  'Schoolbag and daily habits',
  'When to seek professional guidance',
];

const TAKEAWAYS = [
  {
    number: '01',
    title: 'Easy activities',
    description: 'Playful fine motor ideas you can practice at home with everyday items.',
  },
  {
    number: '02',
    title: 'Posture awareness',
    description: 'Understand healthy sitting, desk height, and screen-time habits as kids grow.',
  },
  {
    number: '03',
    title: 'Parent guidance',
    description: 'Know what everyday signs to observe and when to consult a specialist.',
  },
];

interface LandingPageProps {
  onOpenAdmin: () => void;
}

export function LandingPage({ onOpenAdmin }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div id="home" className="min-h-screen bg-white text-slate-900">
      {/* Announcement strip (non-sticky to preserve mobile viewport) */}
      <div className="bg-[#0B3568] text-white text-xs font-medium py-2.5 px-4 text-center">
        A special learning session for parents &amp; kids
      </div>

      {/* Top Bar Contract: Brand | 4 single-line links | 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            aria-label="Mind Grow Up Jr. home"
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B3568] rounded-md whitespace-nowrap shrink-0"
          >
            <BrandLogo />
          </a>

          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#about"
              className="hover:text-[#0B3568] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#learn"
              className="hover:text-[#0B3568] transition-colors whitespace-nowrap shrink-0"
            >
              What you&apos;ll learn
            </a>
            <a
              href="#expert"
              className="hover:text-[#0B3568] transition-colors whitespace-nowrap shrink-0"
            >
              Meet the expert
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#0B3568] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#register"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B3568] px-4 py-2 text-xs font-semibold text-white hover:bg-[#07264B] transition-colors whitespace-nowrap shrink-0"
            >
              Reserve a spot
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-6 py-4 flex flex-col gap-3 text-sm font-medium text-slate-700"
          >
            <a href="#about" onClick={closeMenu} className="py-1.5 hover:text-[#0B3568]">
              About
            </a>
            <a href="#learn" onClick={closeMenu} className="py-1.5 hover:text-[#0B3568]">
              What you&apos;ll learn
            </a>
            <a href="#expert" onClick={closeMenu} className="py-1.5 hover:text-[#0B3568]">
              Meet the expert
            </a>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onOpenAdmin();
              }}
              className="py-1.5 text-left hover:text-[#0B3568] cursor-pointer"
            >
              Admin panel
            </button>
            <a
              href="#register"
              onClick={closeMenu}
              className="mt-1 inline-flex items-center justify-center rounded-lg bg-[#EE5649] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Reserve a spot
            </a>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-[#F4F8FB] to-white pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-semibold text-[#0F6B5C] mb-4">
                  Parents, please note
                </p>
                <h1 className="font-display text-[clamp(2.5rem,5vw,3.95rem)] font-extrabold text-[#0B3568] leading-[1.06] tracking-[-0.02em] text-balance mb-6">
                  Little habits. <span className="italic text-[#EE5649] pr-1">Stronger</span> futures.
                </h1>
                <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl mb-7">
                  Is your child&apos;s posture getting the attention it deserves? Join us for a
                  friendly, practical session on healthy posture and developing little hands.
                </p>

                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 font-medium mb-8">
                  <span>For parents &amp; kids</span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span>Ages 3–12 years</span>
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <a
                    href="#register"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EE5649] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#D94538] transition-colors whitespace-nowrap"
                  >
                    Save your seat
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <span className="text-sm text-slate-500">Limited seats available</span>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-2xl overflow-hidden border border-slate-200/80 bg-[#F4F8FB] flex flex-col">
                  <div className="relative flex-1 min-h-[280px] sm:min-h-[360px]">
                    <ImageWithFallback
                      src={HERO_IMAGE}
                      alt="A smiling child sitting upright with healthy posture at a sunlit wooden desk while threading wooden beads"
                      fallbackTitle="Growing Strong, Sitting Right"
                      fallbackTone="navy"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="px-5 py-3.5 bg-white border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="font-medium text-[#0B3568]">
                      Small steps, healthy growth
                    </span>
                    <span>Led by Dr. Shilpa Suresh Bharati</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width Event Details Strip below hero */}
            <section
              aria-label="Event details"
              className="mt-12 lg:mt-14 rounded-2xl border border-slate-200 bg-white grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200"
            >
              <div className="px-7 py-6">
                <div className="text-xs font-medium text-slate-500 mb-1">Date</div>
                <div className="font-display text-lg font-bold text-[#0B3568]">
                  Sunday, 3 January 2027
                </div>
              </div>
              <div className="px-7 py-6">
                <div className="text-xs font-medium text-slate-500 mb-1">Time</div>
                <div className="font-display text-lg font-bold text-[#0B3568] tabular-nums">
                  11:45 AM
                </div>
              </div>
              <div className="px-7 py-6">
                <div className="text-xs font-medium text-slate-500 mb-1">Who it&apos;s for</div>
                <div className="font-display text-lg font-bold text-[#0B3568]">
                  Parents &amp; children (3–12)
                </div>
              </div>
            </section>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="scroll-mt-16 py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
              <div className="lg:col-span-6">
                <p className="text-sm font-semibold text-[#0F6B5C] mb-3">
                  A little care goes a long way
                </p>
                <h2 className="font-display text-[clamp(2rem,3.4vw,2.85rem)] font-extrabold text-[#0B3568] leading-[1.12] tracking-[-0.02em] text-balance">
                  Growing well is about{' '}
                  <span className="italic text-[#EE5649] pr-1">the little things.</span>
                </h2>
              </div>
              <div className="lg:col-span-6">
                <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                  From the way children hold a pencil to the way they sit at a desk, everyday
                  habits can support their comfort, confidence and development. This session brings
                  two useful topics together in one parent-friendly experience.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* What You'll Learn — Asymmetric editorial 2-topic showcase */}
        <section id="learn" className="scroll-mt-16 py-12 lg:py-20 bg-[#F4F8FB]">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
              {/* Topic 01 */}
              <article className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
                <div className="aspect-[16/10] overflow-hidden bg-[#FFF6E3]">
                  <ImageWithFallback
                    src={FINE_MOTOR_IMAGE}
                    alt="Child hands threading wooden beads beside clay shapes and wooden clothespins"
                    fallbackTitle="Fine motor activities"
                    fallbackTone="sun"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-8 flex-1 flex flex-col">
                  <div className="text-xs font-medium text-slate-500 mb-2">
                    01 · Developing little hands
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#0B3568] tracking-tight mb-3">
                    Fine motor activities for children
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Explore simple, playful activities that encourage hand coordination and
                    everyday skills.
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-800 mb-8">
                    {FINE_MOTOR_ITEMS.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#0F6B5C] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-5 border-t border-slate-100 text-xs font-medium text-[#9A5B06]">
                    Stronger grip · Everyday skills
                  </div>
                </div>
              </article>

              {/* Topic 02 */}
              <article className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
                <div className="aspect-[16/10] overflow-hidden bg-[#E9F6F2]">
                  <ImageWithFallback
                    src={POSTURE_IMAGE}
                    alt="Schoolchild reading a book with healthy upright posture and feet flat at an ergonomic wooden desk"
                    fallbackTitle="Understanding posture"
                    fallbackTone="mint"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-8 flex-1 flex flex-col">
                  <div className="text-xs font-medium text-slate-500 mb-2">
                    02 · Growing straight
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#0B3568] tracking-tight mb-3">
                    Understanding posture in growing children
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Learn about posture habits and what parents can look out for as children grow.
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-800 mb-8">
                    {POSTURE_ITEMS.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#0F6B5C] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-5 border-t border-slate-100 text-xs font-medium text-[#0F6B5C]">
                    Better awareness · Healthy habits
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Parent Takeaways */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6">
                <p className="text-sm font-semibold text-[#0F6B5C] mb-3">Parent takeaways</p>
                <h2 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold text-[#0B3568] leading-[1.12] tracking-[-0.02em] text-balance mb-4">
                  Practical ideas you can{' '}
                  <span className="italic text-[#EE5649] pr-1">take home.</span>
                </h2>
                <p className="text-base text-slate-600 leading-relaxed mb-10 max-w-xl">
                  Leave with simple ideas to encourage movement, hand skills and posture awareness
                  in your child&apos;s everyday routine.
                </p>

                <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                  {TAKEAWAYS.map((item) => (
                    <div key={item.number} className="py-5 grid grid-cols-12 gap-4 items-baseline">
                      <span className="col-span-2 sm:col-span-1 font-mono text-sm font-semibold text-[#EE5649] tabular-nums">
                        {item.number}
                      </span>
                      <div className="col-span-10 sm:col-span-11">
                        <h3 className="font-display text-lg font-bold text-[#0B3568] mb-1">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-slate-200/80 bg-[#F4F8FB]">
                  <div className="aspect-[16/10]">
                    <ImageWithFallback
                      src={TAKEAWAY_IMAGE}
                      alt="Minimal flat-lay of wooden beads, modeling clay, chunky pencils, and wooden tweezers on linen"
                      fallbackTitle="Home activity essentials"
                      fallbackTone="navy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Meet Your Session Expert */}
        <section id="expert" className="scroll-mt-16 py-16 lg:py-24 bg-[#F4F8FB]">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-5">
                <div className="rounded-2xl overflow-hidden border border-slate-200/80 bg-white max-w-md mx-auto lg:mx-0">
                  <div className="aspect-[3/4]">
                    <ImageWithFallback
                      src={EXPERT_IMAGE}
                      alt="Dr. Shilpa Suresh Bharati, Child Health Expert"
                      fallbackTitle="Dr. Shilpa Suresh Bharati"
                      fallbackTone="navy"
                      className="w-full h-full object-cover object-[center_18%]"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="text-sm font-semibold text-[#0F6B5C] mb-3">
                  Meet your session expert
                </p>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-extrabold text-[#0B3568] leading-[1.1] tracking-[-0.02em] text-balance mb-3">
                  Dr. Shilpa{' '}
                  <span className="italic text-[#EE5649] pl-0.5 pr-1">Suresh Bharati</span>
                </h2>
                <p className="text-base font-semibold text-slate-800 mb-5">Child Health Expert</p>
                <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                  Join Dr. Shilpa for an informative session focused on children&apos;s fine motor
                  development and posture awareness. Designed to give parents practical clarity on
                  daily habits, desk setup, and healthy growth milestones.
                </p>
                <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <span>A supportive session for parents &amp; children</span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span>Ages 3–12 years</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Registration / Lead Capture Section */}
        <section id="register" className="scroll-mt-16 py-16 lg:py-24 bg-[#0B3568] text-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 lg:pt-6">
                <p className="text-sm font-medium text-[#63D2B6] mb-3">
                  Your child&apos;s next little step
                </p>
                <h2 className="font-display text-[clamp(2rem,3.5vw,2.9rem)] font-extrabold text-white leading-[1.1] tracking-[-0.02em] text-balance mb-5">
                  Be part of the{' '}
                  <span className="italic text-[#FF9B91] pr-1">growing journey.</span>
                </h2>
                <p className="text-base text-slate-200 leading-relaxed mb-8 max-w-md">
                  Register your interest for the session. The organizer will confirm the venue or
                  online joining details after registration.
                </p>

                <div className="border-t border-white/15 pt-6 space-y-2 text-sm text-slate-200">
                  <div className="font-semibold text-white">Session schedule</div>
                  <div>Sunday, 3 January 2027 · 11:45 AM</div>
                  <div>For parents &amp; children ages 3–12</div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <LeadCaptureForm />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <a href="#home" aria-label="Mind Grow Up Jr. home">
              <BrandLogo />
            </a>
            <p className="mt-2.5 text-sm text-slate-500">
              Helping little minds and bodies grow, one day at a time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <a href="#about" className="hover:text-[#0B3568] transition-colors">
              About
            </a>
            <a href="#learn" className="hover:text-[#0B3568] transition-colors">
              What you&apos;ll learn
            </a>
            <a href="#expert" className="hover:text-[#0B3568] transition-colors">
              Meet the expert
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#0B3568] transition-colors cursor-pointer"
            >
              Admin panel
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 lg:px-10 mt-8 pt-6 border-t border-slate-100 text-xs text-slate-500">
          © 2027 Mind Grow Up Jr. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
