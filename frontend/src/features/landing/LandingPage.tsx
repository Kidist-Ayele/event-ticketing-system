import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { Navbar } from '../../components/layout/Navbar';
import { ParallaxHero } from '../../components/motion/ParallaxHero';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { LandingSections } from './LandingSections';
import './Landing.css';

export function LandingPage() {
  return (
    <div>
      <Navbar />
      <ParallaxHero
        backgroundSrc="/images/hero-armchair.jpg"
        backgroundAlt="Plush red velvet cinema armchair illuminated by warm amber projector beam"
      >
        <div className="hero-content">
          <span className="hero-eyebrow">
            <Icon name="play_arrow" size={16} />
            Now Showing in Addis Ababa
          </span>
          <h1 className="font-display hero-title">More than just a movie.</h1>
          <p className="hero-subtitle">
            Reserve velvet seats for opening-night premieres, live Champions League watch parties, indie Q&amp;As, and midnight marathons — delivered with instant 3D QR passes.
          </p>
          <div className="hero-cta-row">
            <Link to="/events">
              <Button size="lg">
                Explore Screenings
                <Icon name="arrow_forward" size={18} />
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="outline" size="lg">Create Account</Button>
            </Link>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
            <Icon name="location_on" size={18} style={{ color: 'var(--color-primary)' }} />
            Addis Ababa · Ethiopia
          </span>
        </div>
      </ParallaxHero>
      <LandingSections />
      <Footer />
    </div>
  );
}
