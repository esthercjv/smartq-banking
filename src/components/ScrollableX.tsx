import React, { useEffect, useRef, useState } from 'react';

interface ScrollableXProps {
  children: React.ReactNode;
  className?: string;
  hint?: string;
}

/**
 * Wraps content that may be wider than a phone screen (tables, wide charts).
 * It scrolls horizontally inside itself so the page never scrolls sideways,
 * and shows a small swipe hint only while the content actually overflows.
 */
export default function ScrollableX({
  children,
  className = '',
  hint = 'Swipe sideways to see more',
}: ScrollableXProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const check = () => setOverflowing(el.scrollWidth > el.clientWidth + 1);
    check();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(check);
      observer.observe(el);
      if (el.firstElementChild) observer.observe(el.firstElementChild);
    }
    window.addEventListener('resize', check);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', check);
    };
  }, []);

  return (
    <div className="min-w-0 max-w-full">
      <div ref={scrollRef} className={`scroll-x ${className}`}>
        {children}
      </div>
      {overflowing && (
        <p
          className="mt-1.5 text-[11px] font-semibold text-[#755b00] select-none"
          aria-hidden="true"
        >
          {hint} <span aria-hidden="true">→</span>
        </p>
      )}
    </div>
  );
}
