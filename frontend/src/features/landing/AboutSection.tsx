import { useState } from 'react';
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
  const [activeIndex, setActiveIndex] = useState(1);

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
            See what&apos;s screening next, book your ticket online in ETB, and walk in with your verified QR code.
          </p>
        </ScrollReveal>

        <div
          className="about-grid"
          onMouseLeave={() => setActiveIndex(1)}
        >
          {ABOUT_CARDS.map((card, idx) => (
            <ScrollReveal key={card.num} direction={card.direction} delayMs={card.delay}>
              <article
                className={`about-card ${activeIndex === idx ? 'is-featured' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                tabIndex={0}
              >
                <div className="about-card-top">
                  <span className="about-icon-circle">
                    <Icon name={card.icon} size={22} />
                  </span>
                  <span className="about-num">{card.num}</span>
                </div>
                <div>
                  <h3 className="about-card-title">{card.title}</h3>
                  <p className="about-card-desc">{card.text}</p>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
