import { useEffect, useState } from 'react';
import { ArrowRight, Cpu, Bot, Users } from 'lucide-react';
import { EVENT_INFO, HACKATHON_DOMAINS } from '../shared/hackathon';
import { ImageWithFallback } from '../components/ImageWithFallback';
import type { AppRoute } from '../components/Navbar';

interface HomePageProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

const DOMAIN_DESCRIPTIONS: Record<(typeof HACKATHON_DOMAINS)[number], string> = {
  'Artificial Intelligence & Machine Learning':
    'Computer vision, language interfaces, predictive modeling, and efficient edge inference.',
  'VLSI & Chip Design':
    'RTL synthesis, FPGA prototyping, low-power digital logic, and verification workflows.',
  'Internet of Things (IoT)':
    'Sensor networks, microcontroller telemetry, campus automation, and resilient firmware.',
  'Robotics & Automation':
    'Autonomous navigation, actuation control, embedded kinematics, and mechatronic rigs.',
  'Web Development':
    'Full-stack platforms, accessibility engineering, real-time collaboration, and developer tools.',
  'App Development':
    'Native and cross-platform mobile software designed for offline reliability and speed.',
  Cybersecurity:
    'Threat modeling, cryptographic tooling, secure authentication, and defensive auditing.',
  Other:
    'Interdisciplinary engineering builds that bridge energy, biotech, civics, or open research.',
};

const PARTICIPATION_STEPS = [
  {
    step: '01',
    title: 'Verify Eligibility',
    detail:
      'Open to currently enrolled undergraduate and postgraduate students from any recognized college or university with a valid email address.',
  },
  {
    step: '02',
    title: 'Choose Individual or Team',
    detail:
      'Compete solo or register a team of 2 to 4 members (including the team leader). Interdisciplinary and cross-college teams are welcome.',
  },
  {
    step: '03',
    title: 'Submit One Entry',
    detail:
      'Provide personal, educational, and track details along with a concise problem statement. Duplicate email registrations are blocked automatically.',
  },
  {
    step: '04',
    title: 'Save Confirmation ID',
    detail:
      'Download or print your unique APX-2026 registration ID immediately after submission for venue check-in on opening day.',
  },
];

const SCHEDULE_ITEMS = [
  {
    day: 'Day 1 · Feb 19',
    time: '08:30 AM – 10:30 AM',
    title: 'Check-In, Hardware Kit Issue & Opening Keynote',
    location: 'Main Auditorium',
  },
  {
    day: 'Day 1 · Feb 19',
    time: '11:00 AM',
    title: 'Hacking Commences & Track Problem Briefing',
    location: 'Engineering Block C',
  },
  {
    day: 'Day 2 · Feb 20',
    time: '02:00 PM – 05:00 PM',
    title: 'Mentor Architecture Review & Mid-Point Checkpoint',
    location: 'Innovation Labs',
  },
  {
    day: 'Day 3 · Feb 21',
    time: '09:00 AM – 01:30 PM',
    title: 'Prototype Freeze, Final Demos & Jury Evaluation',
    location: 'Main Auditorium',
  },
  {
    day: 'Day 3 · Feb 21',
    time: '03:00 PM',
    title: 'Award Ceremony & Closing Remarks',
    location: 'Main Auditorium',
  },
];

interface PublicCounts {
  totalRegistrations: number;
  totalTeams: number;
  totalColleges: number;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [counts, setCounts] = useState<PublicCounts | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicCounts | null) => {
        if (active && data && typeof data.totalRegistrations === 'number') {
          setCounts(data);
        }
      })
      .catch(() => {
        // Non-blocking decorative summary counts
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section id="overview" className="relative overflow-hidden bg-[#0A0B0F] text-white">
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Text */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#93C5FD]">
                {EVENT_INFO.edition}
              </p>
              <h1 className="font-display text-balance mt-4 text-[clamp(2.5rem,4.5vw,3.75rem)] font-bold leading-[1.06] tracking-tight text-white">
                {EVENT_INFO.title}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-300 sm:text-lg">
                {EVENT_INFO.tagline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap"
                >
                  Register Now
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/', 'instructions')}
                  className="inline-flex items-center px-2 py-3 text-sm font-medium text-neutral-300 transition-colors hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Read participation rules
                </button>
              </div>
            </div>

            {/* Hero Architectural Photograph */}
            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#11131C] lg:h-full lg:aspect-auto lg:min-h-[340px]">
                <ImageWithFallback
                  src="/src/assets/images/hero_hackathon_venue_1797936609512.jpg"
                  alt="Modern university engineering auditorium prepared for ApexHack 2026"
                  fallbackLabel="Innovation Auditorium · Engineering Block C"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0B0F]/75 via-[#0A0B0F]/15 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 px-5 py-4 text-xs text-neutral-200">
                  <span className="truncate">{EVENT_INFO.venue}</span>
                  <span className="tabular-nums font-mono text-neutral-300 whitespace-nowrap shrink-0">36 Hours</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Event Details Strip (full width row below hero) */}
      <section aria-label="Event details" className="border-b border-neutral-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-neutral-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="px-5 py-6 sm:px-8">
            <p className="text-xs font-medium text-neutral-500">Event Date</p>
            <p className="mt-1.5 font-display text-base font-semibold text-[#0A0B0F] tabular-nums">
              {EVENT_INFO.eventDate}
            </p>
          </div>
          <div className="px-5 py-6 sm:px-8 border-t border-neutral-200 sm:border-t-0">
            <p className="text-xs font-medium text-neutral-500">Registration Deadline</p>
            <p className="mt-1.5 font-display text-base font-semibold text-[#0A0B0F] tabular-nums">
              February 10, 2027
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 tabular-nums">11:59 PM IST</p>
          </div>
          <div className="px-5 py-6 sm:px-8 border-t border-neutral-200 lg:border-t-0">
            <p className="text-xs font-medium text-neutral-500">Venue</p>
            <p className="mt-1.5 font-display text-base font-semibold text-[#0A0B0F]">
              {EVENT_INFO.venue}
            </p>
          </div>
          <div className="px-5 py-6 sm:px-8 border-t border-neutral-200 lg:border-t-0">
            <p className="text-xs font-medium text-neutral-500">Participation Format</p>
            <p className="mt-1.5 font-display text-base font-semibold text-[#0A0B0F] tabular-nums">
              Individual or Teams of 2–4
              {counts && counts.totalRegistrations > 0 && (
                <span className="ml-2 text-xs font-normal text-neutral-500 font-mono">
                  · {counts.totalRegistrations} entered
                </span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Tracks & Domains Showcase */}
      <section id="tracks" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#2563EB]">Competition Tracks</p>
          <h2 className="font-display text-balance mt-2 text-3xl font-bold tracking-tight text-[#0A0B0F] sm:text-4xl">
            Eight engineering domains built for hands-on prototyping
          </h2>
          <p className="mt-3 text-base leading-relaxed text-neutral-600">
            Select your primary track during registration. Hardware benches, lab power, and
            mentor review slots are allocated according to your chosen domain.
          </p>
        </div>

        {/* Asymmetric editorial photography pair */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
              <ImageWithFallback
                src="/src/assets/images/track_hardware_vlsi_1797936608956.jpg"
                alt="Dark silicon microchip wafer and printed circuit board representing VLSI and IoT tracks"
                fallbackLabel="Silicon & Embedded Hardware Track"
                icon={<Cpu className="h-8 w-8" />}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <p className="text-xs font-medium text-neutral-500">
                Hardware · Silicon · Firmware
              </p>
              <h3 className="font-display mt-1.5 text-lg font-semibold text-[#0A0B0F]">
                VLSI, Chip Design & Connected IoT Systems
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Design verified digital architectures, deploy microcontroller sensor meshes, and
                demonstrate live hardware-software integration for our engineering jury.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
              <ImageWithFallback
                src="/src/assets/images/track_ai_robotics_1797936608127.jpg"
                alt="Matte-black robotic arm inside a modern university laboratory representing AI and Robotics tracks"
                fallbackLabel="AI, Robotics & Software Track"
                icon={<Bot className="h-8 w-8" />}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <p className="text-xs font-medium text-neutral-500">
                Intelligence · Automation · Software
              </p>
              <h3 className="font-display mt-1.5 text-lg font-semibold text-[#0A0B0F]">
                Applied AI, Robotics & Secure Full-Stack Apps
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Move beyond slide decks with working models, autonomous prototypes, responsive
                web platforms, and resilient security tooling tested under realistic conditions.
              </p>
            </div>
          </div>
        </div>

        {/* All 8 domains clean directory */}
        <div className="mt-10 grid grid-cols-1 border-t border-neutral-200 sm:grid-cols-2 lg:grid-cols-4">
          {HACKATHON_DOMAINS.map((domain, index) => (
            <div
              key={domain}
              className="border-b border-neutral-200 py-6 pr-6 sm:odd:pr-8 lg:border-r lg:border-neutral-200/70 lg:px-5 lg:[&:nth-child(4n)]:border-r-0 lg:[&:nth-child(4n+1)]:pl-0"
            >
              <span className="font-mono text-xs font-medium text-[#6D28D9] tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="font-display mt-2 text-base font-semibold text-[#0A0B0F]">
                {domain}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                {DOMAIN_DESCRIPTIONS[domain]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Participation Instructions Section */}
      <section
        id="instructions"
        className="border-y border-neutral-200 bg-white py-16 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-sm font-medium text-[#6D28D9]">How It Works</p>
              <h2 className="font-display text-balance mt-2 text-3xl font-bold tracking-tight text-[#0A0B0F] sm:text-4xl">
                Participation instructions
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-neutral-600">
                Registration takes less than five minutes. Review these four guidelines before
                submitting your individual or team entry.
              </p>

              <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
                {PARTICIPATION_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="grid grid-cols-[40px_1fr] items-baseline gap-4 py-5"
                  >
                    <span className="font-mono text-sm font-semibold text-[#2563EB] tabular-nums">
                      {item.step}.
                    </span>
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#0A0B0F]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-[#FAFAFA] lg:h-full">
                <div className="aspect-[4/3] w-full overflow-hidden lg:h-full">
                  <ImageWithFallback
                    src="/src/assets/images/campus_collaboration_1797936612284.jpg"
                    alt="University engineering students collaborating around laptops and an IoT breadboard"
                    fallbackLabel="Cross-disciplinary Student Teams"
                    icon={<Users className="h-8 w-8" />}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Schedule Overview */}
      <section id="schedule" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[#2563EB]">Event Timeline</p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0A0B0F]">
              Three-day schedule
            </h2>
          </div>
          <p className="text-sm text-neutral-500">
            All sessions hosted at {EVENT_INFO.campus}.
          </p>
        </div>

        <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
          {SCHEDULE_ITEMS.map((item) => (
            <div
              key={item.time + item.title}
              className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:items-center sm:gap-6"
            >
              <span className="font-mono text-xs font-medium text-neutral-500 sm:col-span-3 tabular-nums">
                {item.day} · {item.time}
              </span>
              <span className="font-display text-base font-semibold text-[#0A0B0F] sm:col-span-6">
                {item.title}
              </span>
              <span className="text-sm text-neutral-600 sm:col-span-3 sm:text-right">
                {item.location}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#0A0B0F] px-7 py-10 text-white sm:flex-row sm:items-center sm:px-12 sm:py-12">
          <div>
            <h2 className="font-display text-balance text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to reserve your bench at {EVENT_INFO.title}?
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-neutral-300">
              Submit your individual or team details before {EVENT_INFO.registrationDeadline} to
              receive your instant registration ID.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#0A0B0F] transition-colors hover:bg-neutral-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            Start Registration
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>
  );
}
