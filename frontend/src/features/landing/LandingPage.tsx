import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { Navbar } from '../../components/layout/Navbar';
import { CinemaChair3D } from '../../components/motion/CinemaChair3D';
import { Icon } from '../../components/ui/Icon';
import { HERO_SLIDES } from './heroSlides';
import { LandingSections } from './LandingSections';
import './Landing.css';

export function LandingPage() {
  const [index, setIndex] = useState(0);
  const location = useLocation();
  const slide = HERO_SLIDES[index];

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const prev = () => setIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % HERO_SLIDES.length);

  return (
    <div>
      <Navbar overlay />

      <section id="hero" className="hero-stage">
        <img
          src="/images/auth-auditorium.jpg"
          alt=""
          aria-hidden="true"
          className="hero-backdrop-img"
        />
        <div className="hero-atmosphere" aria-hidden="true" />

        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <Icon name="play_arrow" size={16} style={{ color: 'var(--color-primary)' }} />
              {slide.eyebrow}
            </span>
            <h1 className="hero-title">
              {slide.line1}
              <br />
              {slide.line2Prefix}
              <span className="hero-accent">{slide.line2Accent}</span>
            </h1>
            <p className="hero-subtitle">{slide.subtitle}</p>
            <Link to={slide.ctaTo} className="hero-cta-pill">
              {slide.ctaLabel}
              <Icon name="chevron_right" size={20} />
            </Link>
          </div>

          <CinemaChair3D accentColor={slide.spotColor} targetYaw={slide.chairYaw} />
        </div>

        <div className="container hero-bottom-bar">
          <div style={{ width: 120, display: 'none' }} aria-hidden="true" />
          <span className="hero-location">
            <span className="hero-location-line" />
            <Icon name="location_on" size={16} style={{ color: 'var(--color-primary)' }} />
            Addis Ababa · Ethiopia
            <span className="hero-location-line" style={{ transform: 'scaleX(-1)' }} />
          </span>

          <div className="hero-carousel" aria-label="Featured experiences">
            <button type="button" className="carousel-btn" aria-label="Previous slide" onClick={prev}>
              <Icon name="chevron_left" size={18} />
            </button>
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                className={`carousel-dot ${i === index ? 'active' : ''}`}
                onClick={() => setIndex(i)}
              />
            ))}
            <button type="button" className="carousel-btn" aria-label="Next slide" onClick={next}>
              <Icon name="chevron_right" size={18} />
            </button>
          </div>
        </div>
      </section>

      <LandingSections />
      <Footer />
    </div>
  );
}
