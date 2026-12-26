import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AboutSection } from './AboutSection';

const EXPERIENCES = [
  {
    tag: 'Live Football',
    title: 'Giant-Screen Match Nights',
    desc: 'Champions League & Premier League watch parties with stadium sound and packed lounge energy.',
    img: '/images/poster-football.jpg',
    featured: false,
  },
  {
    tag: 'IMAX Premieres',
    title: 'Blockbuster Releases',
    desc: 'Deep velvet seating, warm amber lighting, and towering 4K projection for opening-night magic.',
    img: '/images/poster-scifi.jpg',
    featured: true,
  },
  {
    tag: 'Marathons',
    title: 'Midnight Trilogy Nights',
    desc: 'Back-to-back sci-fi classics with coffee breaks and curated film intros till sunrise.',
    img: '/images/poster-marathon.jpg',
    featured: false,
  },
];

export function LandingSections() {
  return (
    <>
      <AboutSection />

      <section id="experiences" className="landing-section container">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: '1rem' }}>
          <div>
            <Badge tone="velvet">Experiences</Badge>
            <h2 className="font-display" style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.5rem)', margin: '0.75rem 0 0' }}>
              Something glowing every night.
            </h2>
          </div>
          <Link to="/events">
            <Button variant="outline">View Full Lineup</Button>
          </Link>
        </div>

        <div className="steps-grid" style={{ marginTop: '2.5rem' }}>
          {EXPERIENCES.map((item) => (
            <article
              key={item.title}
              className={`experience-card ${item.featured ? 'experience-card-featured' : ''}`}
            >
              <img src={item.img} alt={item.title} className="experience-img" />
              <div style={{ padding: '1.35rem' }}>
                <Badge tone={item.featured ? 'amber' : 'neutral'}>{item.tag}</Badge>
                <h3 className="font-display" style={{ margin: '0.7rem 0 0.4rem', fontSize: '1.25rem' }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                  {item.desc}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container" style={{ paddingTop: '1rem' }}>
        <div className="quote-band">
          <p className="font-display" style={{ fontSize: 'clamp(1.35rem, 2.6vw, 2rem)', margin: '0 auto 1.25rem', maxWidth: 680, lineHeight: 1.3 }}>
            “One seat per pass. One scan per door. Zero chaos at kickoff.”
          </p>
          <Link to="/events">
            <Button size="lg">Grab Your Pass</Button>
          </Link>
        </div>
      </section>
    </>
  );
}
