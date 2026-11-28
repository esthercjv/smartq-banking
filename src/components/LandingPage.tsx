import React from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  Smartphone,
  Clock,
  Users,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  UserCheck,
  Ticket,
  Activity,
} from 'lucide-react';

interface RoleCardItem {
  title: string;
  description: string;
  buttonLabel: string;
  to: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

interface StepItem {
  number: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const ROLE_CARDS: RoleCardItem[] = [
  {
    title: 'Customer',
    description: 'Get a digital queue ticket and track your turn in real time.',
    buttonLabel: 'Customer login',
    to: '/login',
    icon: Smartphone,
  },
  {
    title: 'Frontline Staff',
    description:
      'Manage the service counter and update queue status as customers are served.',
    buttonLabel: 'Staff login',
    to: '/staff-login',
    icon: UserCheck,
  },
  {
    title: 'Branch Manager',
    description:
      'Monitor queue performance and view daily reports and service trends.',
    buttonLabel: 'Manager login',
    to: '/staff-login',
    icon: BarChart3,
  },
  {
    title: 'System Administrator',
    description:
      'Manage user accounts, banking services and branch counters.',
    buttonLabel: 'Admin login',
    to: '/staff-login',
    icon: ShieldCheck,
  },
];

const HOW_IT_WORKS_STEPS: StepItem[] = [
  {
    number: '01',
    title: 'Choose your service',
    description:
      'Sign in and select the banking service you need, such as teller transactions, account opening or loan enquiries.',
    icon: Landmark,
  },
  {
    number: '02',
    title: 'Get your queue number',
    description:
      'Receive your digital ticket and estimated waiting time based on the current queue.',
    icon: Ticket,
  },
  {
    number: '03',
    title: 'Track your queue',
    description:
      'Monitor your queue status in real time and proceed to the assigned counter when your number is called.',
    icon: Clock,
  },
];

const FEATURES: FeatureItem[] = [
  {
    title: 'Live Queue Tracking',
    description:
      'View the tickets being served and check your queue position from any device.',
    icon: Activity,
  },
  {
    title: 'Estimated Waiting Time',
    description:
      'Get an estimated wait time when joining the queue so you can plan your visit.',
    icon: Clock,
  },
  {
    title: 'Role-Based Access',
    description:
      'Dedicated portals with specific access for customers, staff, branch managers and system administrators.',
    icon: Users,
  },
  {
    title: 'Branch Analytics',
    description:
      'Monitor daily ticket volume and counter performance to support better staffing decisions.',
    icon: BarChart3,
  },
];

export default function LandingPage() {
  const handleSectionScroll = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    event.preventDefault();
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F9F9] text-[#1A1C1C] font-sans antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#C5C6CF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#home"
            onClick={(e) => handleSectionScroll(e, 'home')}
            className="flex items-center gap-2.5 text-[#00081E] font-bold text-[17px] sm:text-[18px] tracking-tight whitespace-nowrap shrink-0 rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1F44]"
          >
            <Landmark className="w-5 h-5 text-[#0A1F44] shrink-0" aria-hidden={true} />
            <span>SmartQ Banking</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-5 md:gap-7 text-[15px] font-medium text-[#44464E]"
          >
            <a
              href="#home"
              onClick={(e) => handleSectionScroll(e, 'home')}
              className="hover:text-[#00081E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-[4px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1F44]"
            >
              Home
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => handleSectionScroll(e, 'how-it-works')}
              className="hover:text-[#00081E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-[4px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1F44]"
            >
              How it works
            </a>
            <a
              href="#features"
              onClick={(e) => handleSectionScroll(e, 'features')}
              className="hover:text-[#00081E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-[4px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1F44]"
            >
              Features
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section (fills the first screen) */}
        <section
          id="home"
          className="bg-[#0A1F44] text-[#FFFFFF] scroll-mt-16 border-b border-[#00081E] min-h-[calc(100svh-4rem)] flex items-center"
        >
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="max-w-3xl">
              <h1 className="text-[28px] sm:text-[38px] lg:text-[44px] font-bold leading-[1.2] tracking-tight text-[#FFFFFF] text-balance">
                Smart queue management for banks with live status
              </h1>
              <p className="mt-4 sm:mt-5 text-[16px] sm:text-[18px] leading-[1.6] text-[#DCE2EE] max-w-2xl">
                Choose your service in advance and get a digital ticket to track your queue in real time.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-[6px] bg-[#FED977] text-[#584400] hover:bg-[#F5CE62] font-semibold text-[15px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
                >
                  <span>Login to join a queue</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                </Link>

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-[6px] bg-transparent border border-[#FFFFFF] text-[#FFFFFF] hover:bg-[#132C5C] font-semibold text-[15px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
                >
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Role Selection Section */}
        <section className="bg-[#F9F9F9] py-14 sm:py-18">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[24px] sm:text-[30px] font-bold text-[#00081E] leading-[1.25] tracking-tight">
                Choose your portal
              </h2>
              <p className="mt-2.5 text-[15px] sm:text-[16px] text-[#44464E] leading-[1.6]">
                Select your role to go to the right SmartQ Banking portal.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {ROLE_CARDS.map((card) => {
                const IconComponent = card.icon;

                return (
                  <div
                    key={card.title}
                    className="bg-[#FFFFFF] border border-[#C5C6CF] rounded-[8px] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-[6px] bg-[#F3F3F3] border border-[#C5C6CF] flex items-center justify-center text-[#0A1F44] shrink-0">
                          <IconComponent className="w-5 h-5" aria-hidden={true} />
                        </div>
                        <h3 className="text-[18px] font-semibold text-[#00081E] leading-snug min-w-0">
                          {card.title}
                        </h3>
                      </div>
                      <p className="mt-3.5 text-[15px] text-[#44464E] leading-[1.55]">
                        {card.description}
                      </p>
                    </div>

                    <div className="mt-6">
                      <Link
                        to={card.to}
                        className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-[6px] font-semibold text-[15px] transition-colors whitespace-nowrap bg-[#FFFFFF] border border-[#C5C6CF] text-[#00081E] hover:bg-[#FED977] hover:border-[#FED977] hover:text-[#584400] focus-visible:bg-[#FED977] focus-visible:border-[#FED977] focus-visible:text-[#584400] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1F44]"
                      >
                        <span>{card.buttonLabel}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="bg-[#F3F3F3] border-y border-[#C5C6CF] py-14 sm:py-18 scroll-mt-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[24px] sm:text-[30px] font-bold text-[#00081E] leading-[1.25] tracking-tight">
                How it works
              </h2>
              <p className="mt-2.5 text-[15px] sm:text-[16px] text-[#44464E] leading-[1.6]">
                Three straightforward steps from choosing your service to reaching the counter.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
              {HOW_IT_WORKS_STEPS.map((step) => {
                const IconComponent = step.icon;

                return (
                  <div
                    key={step.number}
                    className="bg-[#FFFFFF] border border-[#C5C6CF] rounded-[8px] p-6 flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[15px] font-bold text-[#755B00] tabular-nums">
                        Step {step.number}
                      </span>
                      <div className="w-10 h-10 rounded-[6px] bg-[#F3F3F3] border border-[#C5C6CF] flex items-center justify-center text-[#0A1F44]">
                        <IconComponent className="w-5 h-5" aria-hidden={true} />
                      </div>
                    </div>
                    <h3 className="mt-4 text-[18px] font-semibold text-[#00081E] leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[15px] text-[#44464E] leading-[1.6]">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-[#F9F9F9] py-14 sm:py-18 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[24px] sm:text-[30px] font-bold text-[#00081E] leading-[1.25] tracking-tight">
                Features
              </h2>
              <p className="mt-2.5 text-[15px] sm:text-[16px] text-[#44464E] leading-[1.6]">
                Designed to make branch visits easier for customers and more organised for staff.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {FEATURES.map((feature) => {
                const IconComponent = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="bg-[#FFFFFF] border border-[#C5C6CF] rounded-[8px] p-6 flex items-start gap-4"
                  >
                    <div className="w-11 h-11 rounded-[6px] bg-[#F3F3F3] border border-[#C5C6CF] flex items-center justify-center text-[#0A1F44] shrink-0">
                      <IconComponent className="w-5 h-5" aria-hidden={true} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[18px] font-semibold text-[#00081E] leading-snug">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-[15px] text-[#44464E] leading-[1.6]">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}