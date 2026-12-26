import { useState } from 'react';
import { HangingBulb } from '../../components/motion/HangingBulb';
import { ScrollReveal } from '../../components/motion/ScrollReveal';
import { Icon } from '../../components/ui/Icon';
import './AboutSection.css';

const ABOUT_CARDS = [
  {
    num: '01',
    icon: 'calendar_month',
    title: "See What's Next",
    text: 'Check upcoming movies, live football matches, and premieres in real time before they sell out.',
    direction: 'left' as const,
    delay: 80,
  },
  {
    num: '02',
    icon: 'confirmation_number',
    title: 'Book From Anywhere',
    text: 'Reserve your spot for any specific event online in ETB from your phone—no queues at the box office.',
    direction: 'up' as const,
    delay: 180,
  },
  {
    num: '03',
    icon: 'qr_code_2',
    title: 'Verified QR Entrance',
    text: 'Get your unique, verified QR code pass to scan at the door and secure your place at the event.',
    direction: 'right' as const,
    delay: 280,
  },
];

export function AboutSection() {
  const [litIndex, setLitIndex] = useState(1);
  const [swayCounts, setSwayCounts] = useState([0, 0, 0]);

  const toggleLight = (idx: number) => {
    setLitIndex(idx);
    setSwayCounts((prev) => prev.map((count, i) => (i === idx ? count + 1 : count)));
  };

  return (
    <section id="about" className="about-section">
      <div className="about-screen-glow" aria-hidden="true" />

      <div className="container">
        <ScrollReveal direction="up" className="about-header">
          <span className="about-eyebrow">About Reelora</span>
          <h2 className="about-title">
            Your place on the big screen,
            <br />
            secured from anywhere.
          </h2>
          <p className="about-subtitle">
            Click any spotlight below to light up how REELORA takes you from discovery to the velvet seat.
          </p>
        </ScrollReveal>

        <div className="about-rail" aria-hidden="true" />

        <div className="about-grid">
          {ABOUT_CARDS.map((card, idx) => {
            const isLit = litIndex === idx;
            return (
              <ScrollReveal key={card.num} direction={card.direction} delayMs={card.delay}>
                <div className="about-slot">
                  <HangingBulb isOn={isLit} swayKey={swayCounts[idx]} />

                  <button
                    type="button"
                    className={`about-card ${isLit ? 'is-lit' : ''}`}
                    aria-pressed={isLit}
                    onClick={() => toggleLight(idx)}
                  >
                    <span className="about-num">{card.num}</span>
                    <span className="about-icon-circle">
                      <Icon name={card.icon} size={23} />
                    </span>
                    <h3 className="about-card-title">{card.title}</h3>
                    <p className="about-card-desc">{card.text}</p>
                    <span className="about-hint">
                      {isLit ? '● Light On' : 'Click to turn on'}
                    </span>
                  </button>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
