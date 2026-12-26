import { useEffect, useState } from 'react';
import { ScrollReveal } from '../../components/motion/ScrollReveal';
import { Icon } from '../../components/ui/Icon';
import './QuoteSection.css';

const QUOTES = [
  {
    text: 'When the lights dim in Addis, strangers become one audience—and every frame feels alive.',
    label: 'REELORA · VELVET & AMBER CINEMA',
  },
  {
    text: 'Ninety minutes of roar, one giant screen, and a whole hall holding its breath together.',
    label: 'REELORA · MATCHDAY LIVE',
  },
  {
    text: 'Some nights are meant to be felt shoulder to shoulder, under the amber beam of the projector.',
    label: 'REELORA · MIDNIGHT SCREENINGS',
  },
];

const ROTATE_MS = 6500;

export function QuoteSection() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % QUOTES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = QUOTES[index];

  return (
    <section
      className="quote-section"
      aria-label="Cinema quotes"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container">
        <div className="quote-rule" aria-hidden="true" />

        <ScrollReveal direction="up" className="quote-inner">
          <div className="quote-spotlight" aria-hidden="true" />
          <Icon name="format_quote" size={44} className="quote-mark" />

          <div
            key={index}
            className="quote-stage"
            role="button"
            tabIndex={0}
            aria-label="Next quote"
            title="Click for next quote"
            style={{ cursor: 'pointer' }}
            onClick={() => setIndex((prev) => (prev + 1) % QUOTES.length)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIndex((prev) => (prev + 1) % QUOTES.length);
              }
            }}
          >
            <blockquote className="quote-text">&ldquo;{active.text}&rdquo;</blockquote>
            <p className="quote-attrib">{active.label}</p>
          </div>

          <div className="quote-controls" role="tablist" aria-label="Choose a quote">
            {QUOTES.map((q, i) => (
              <button
                key={q.label}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show quote ${i + 1}`}
                className={`quote-dot ${i === index ? 'is-active' : ''}`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        </ScrollReveal>

        <div className="quote-rule" aria-hidden="true">
          <span
            key={index}
            className={`quote-rule-progress ${paused ? 'is-paused' : ''}`}
            style={{ animationDuration: `${ROTATE_MS}ms` }}
          />
        </div>
      </div>
    </section>
  );
}
