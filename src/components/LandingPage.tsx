import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  Activity,
  Clock,
  Users,
  BarChart3,
} from 'lucide-react';

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

interface StepItem {
  number: string;
  text: string;
}

const FEATURES: FeatureItem[] = [
  {
    title: 'Live Queue Tracking',
    description: 'See your place in line from any device.',
    icon: Activity,
  },
  {
    title: 'Estimated Wait Time',
    description: 'Know roughly how long you will wait before you go.',
    icon: Clock,
  },
  {
    title: 'Role-Based Access',
    description:
      'Customers, staff, managers and admins each have their own portal.',
    icon: Users,
  },
  {
    title: 'Branch Analytics',
    description: 'See daily ticket and counter numbers.',
    icon: BarChart3,
  },
];

const HOW_IT_WORKS_STEPS: StepItem[] = [
  {
    number: '1',
    text: 'Create an account or log in.',
  },
  {
    number: '2',
    text: 'Choose your service and get a digital ticket.',
  },
  {
    number: '3',
    text: 'Follow your queue position and wait time, then go to the counter when called.',
  },
];

export default function LandingPage() {
  useEffect(() => {
    const id = 'smartq-landing-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  const handleScrollToTop = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#F9F9F9] text-[#1A1C1C] font-['Inter',sans-serif] antialiased overflow-x-clip"
    >
      {/* Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0A1F44] border-b-2 border-[#FED977]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center gap-x-10 gap-y-3">
          <a
            href="#top"
            onClick={handleScrollToTop}
            className="inline-flex items-center gap-2.5 text-[#FFFFFF] font-['Poppins',sans-serif] font-bold text-[18px] tracking-tight whitespace-nowrap shrink-0 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
          >
            <Landmark className="w-5 h-5 text-[#FED977] shrink-0" aria-hidden={true} />
            <span>SmartQ Banking</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 sm:gap-8 font-['Inter',sans-serif] text-[15px] font-medium text-[#DCE2EE]"
          >
            <a
              href="#features"
              onClick={(e) => handleSectionScroll(e, 'features')}
              className="hover:text-[#FED977] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => handleSectionScroll(e, 'how-it-works')}
              className="hover:text-[#FED977] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
            >
              Guideline
            </a>
            <a
              href="#contact"
              onClick={(e) => handleSectionScroll(e, 'contact')}
              className="hover:text-[#FED977] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-[8px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
            >
              Contact
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-[#0A1F44] text-[#FFFFFF]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 text-left">
                <h1 className="font-['Poppins',sans-serif] text-[32px] sm:text-[42px] lg:text-[48px] font-bold leading-[1.15] tracking-tight text-[#FFFFFF] text-balance">
                  Join the bank queue{' '}
                  <span className="text-[#FED977]">online</span>
                </h1>

                <p className="mt-5 font-['Inter',sans-serif] text-[16px] sm:text-[18px] leading-[1.6] text-[#DCE2EE] max-w-lg">
                  Choose your service, get a digital ticket and follow your queue in real time.
                </p>

                <div className="mt-8 flex flex-row flex-wrap items-center gap-4">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded-[8px] bg-[#FED977] text-[#584400] hover:bg-[#F5CE62] font-['Poppins',sans-serif] font-semibold text-[15px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
                  >
                    Login
                  </Link>

                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded-[8px] bg-transparent border border-[#FED977] text-[#FED977] hover:bg-[#132C5C] font-['Poppins',sans-serif] font-semibold text-[15px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED977]"
                  >
                    Create account
                  </Link>
                </div>
              </div>

              {/* Right Column: Hero Photo */}
              <div className="lg:col-span-6 w-full">
                <div className="w-full aspect-[4/3] rounded-[8px] overflow-hidden shadow-lg border-2 border-[#FED977] bg-[#00081E]">
                  <img
                    src="/pexels-fauxels-3183167.jpg"
                    alt="People waiting and using their phones"
                    className="w-full h-full object-cover object-[center_20%]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-[#FFFFFF] py-16 sm:py-20 lg:py-24 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <h2 className="font-['Poppins',sans-serif] text-[26px] sm:text-[32px] font-bold text-[#0A1F44] leading-[1.2] tracking-tight text-left">
              Features
            </h2>

            <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {FEATURES.map((feature) => {
                const IconComponent = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="bg-[#FFFFFF] border border-[#C5C6CF] rounded-[8px] p-6 text-left flex flex-col"
                  >
                    <div className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] bg-[#0A1F44] shrink-0">
                      <IconComponent
                        className="w-6 h-6 text-[#FED977] stroke-[1.75]"
                        aria-hidden={true}
                      />
                    </div>
                    <h3 className="mt-4 font-['Poppins',sans-serif] text-[18px] font-bold text-[#0A1F44] leading-snug">
                      {feature.title}
                    </h3>
                    <p className="mt-2 font-['Inter',sans-serif] text-[15px] text-[#44464E] leading-[1.6]">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="bg-[#F9F9F9] py-16 sm:py-20 lg:py-24 scroll-mt-16"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <h2 className="font-['Poppins',sans-serif] text-[26px] sm:text-[32px] font-bold text-[#0A1F44] leading-[1.2] tracking-tight text-left">
              Guideline
            </h2>

            <ol className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 list-none p-0 m-0">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <li
                  key={step.number}
                  className="bg-[#0A1F44] border border-[#00081E] rounded-[8px] p-6 text-left flex flex-col"
                >
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-[#FED977] text-[#584400] font-['Poppins',sans-serif] text-[15px] font-bold tabular-nums shrink-0">
                    {step.number}
                  </span>
                  <p className="mt-4 font-['Inter',sans-serif] text-[16px] text-[#FFFFFF] leading-[1.6]">
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="bg-[#0A1F44] text-[#FFFFFF] scroll-mt-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-7 sm:py-8">
          <div className="flex flex-col text-left">
            <div className="inline-flex items-center gap-2.5 text-[#FFFFFF] font-['Poppins',sans-serif] font-bold text-[18px]">
              <Landmark className="w-5 h-5 text-[#FED977] shrink-0" aria-hidden={true} />
              <span>SmartQ Banking</span>
            </div>
            <p className="mt-2 font-['Inter',sans-serif] text-[15px] text-[#DCE2EE] leading-[1.6] max-w-md">
              For queue enquiries or assistance, please speak with a staff member at your branch counter.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-[#1E3663] flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-['Inter',sans-serif] text-[13px] text-[#B8C2D6] text-left">
            <p>© 2026 SmartQ Banking. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
