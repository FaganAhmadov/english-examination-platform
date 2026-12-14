import { useCallback, useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { cn } from '../../utils/formatters';

/**
 * Engnovate-inspired Two-Panel Examination Workspace.
 * - Desktop/Tablet (md+): Side-by-side panels with independent vertical scrolling and a draggable divider.
 * - Mobile (<md): Segmented tab switcher (Content vs Questions/Response) that preserves DOM state & scroll positions.
 */
export function TwoPanelWorkspace({
  leftTitle,
  rightTitle,
  leftContent,
  rightContent,
  activeSectionKey,
  rightScrollRef: externalRightRef,
}) {
  const [splitPercent, setSplitPercent] = useState(50);
  const [mobileTab, setMobileTab] = useState('left'); // 'left' | 'right'
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef(null);
  const leftScrollRef = useRef(null);
  const internalRightRef = useRef(null);
  const rightScrollRef = externalRightRef || internalRightRef;

  // Store per-section scroll positions so switching sections or mobile tabs preserves scroll
  const scrollMemoryRef = useRef({});

  const saveScrollPosition = useCallback(
    (side) => {
      const el = side === 'left' ? leftScrollRef.current : rightScrollRef.current;
      if (!el) return;
      scrollMemoryRef.current[`${activeSectionKey}:${side}`] = el.scrollTop;
    },
    [activeSectionKey, rightScrollRef]
  );

  // Restore scroll position when section or mobile tab changes
  useEffect(() => {
    const leftTop = scrollMemoryRef.current[`${activeSectionKey}:left`] ?? 0;
    const rightTop = scrollMemoryRef.current[`${activeSectionKey}:right`] ?? 0;
    if (leftScrollRef.current) leftScrollRef.current.scrollTop = leftTop;
    if (rightScrollRef.current) rightScrollRef.current.scrollTop = rightTop;
  }, [activeSectionKey, mobileTab, rightScrollRef]);

  // Draggable divider handlers for desktop
  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const next = ((clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(70, Math.max(30, next)));
    };
    const onUp = () => setIsDragging(false);

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove);
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [isDragging]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Mobile segmented control (< md) */}
      <div className="flex shrink-0 border-b border-slate-200 bg-white px-3 py-2 md:hidden">
        <div
          className="grid w-full grid-cols-2 rounded-lg bg-slate-100 p-1"
          role="tablist"
          aria-label="Examination panels"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'left'}
            onClick={() => {
              saveScrollPosition('right');
              setMobileTab('left');
            }}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
              mobileTab === 'left'
                ? 'bg-white text-navy-900 shadow-xs'
                : 'text-slate-600 hover:text-navy-900'
            )}
          >
            {leftTitle}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'right'}
            onClick={() => {
              saveScrollPosition('left');
              setMobileTab('right');
            }}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
              mobileTab === 'right'
                ? 'bg-white text-navy-900 shadow-xs'
                : 'text-slate-600 hover:text-navy-900'
            )}
          >
            {rightTitle}
          </button>
        </div>
      </div>

      {/* Main Two-Panel Container (must have min-h-0 and overflow-hidden for independent scroll!) */}
      <div
        ref={containerRef}
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row"
      >
        {/* LEFT PANEL */}
        <section
          aria-label={leftTitle}
          style={{ '--left-width': `${splitPercent}%` }}
          className={cn(
            'min-h-0 flex-1 flex-col overflow-hidden bg-white md:flex md:flex-none md:w-[var(--left-width)]',
            mobileTab === 'left' ? 'flex' : 'hidden md:flex'
          )}
        >
          <div className="hidden shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50/80 px-5 py-2 md:flex">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {leftTitle}
            </span>
          </div>
          <div
            ref={leftScrollRef}
            onScroll={() => saveScrollPosition('left')}
            data-testid="exam-left-panel"
            className="exam-panel-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6"
          >
            {leftContent}
          </div>
        </section>

        {/* DRAGGABLE DIVIDER (Desktop / Tablet) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panels"
          onMouseDown={() => setIsDragging(true)}
          onTouchStart={() => setIsDragging(true)}
          className={cn(
            'hidden w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-slate-200 bg-slate-100 transition-colors hover:bg-brand-100 md:flex',
            isDragging && 'bg-brand-200'
          )}
        >
          <GripVertical className="h-4 w-4 text-slate-400" />
        </div>

        {/* RIGHT PANEL */}
        <section
          aria-label={rightTitle}
          className={cn(
            'min-h-0 flex-1 flex-col overflow-hidden bg-slate-50/50 md:flex',
            mobileTab === 'right' ? 'flex' : 'hidden md:flex'
          )}
        >
          <div className="hidden shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50/80 px-5 py-2 md:flex">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {rightTitle}
            </span>
          </div>
          <div
            ref={rightScrollRef}
            onScroll={() => saveScrollPosition('right')}
            data-testid="exam-right-panel"
            className="exam-panel-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6"
          >
            {rightContent}
          </div>
        </section>
      </div>
    </div>
  );
}
