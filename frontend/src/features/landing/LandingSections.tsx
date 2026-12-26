import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

const STEPS = [
  {
    num: '01',
    title: 'Pick your screening',
    text: 'Browse movie premieres, live football nights, and midnight marathons with live seat availability.',
  },
  {
    num: '02',
    title: 'Atomic checkout',
    text: 'Reserve limited seats with simulated payments. PostgreSQL guarantees tickets are never oversold.',
  },
  {
    num: '03',
    title: 'Flip & scan at the door',
    text: 'Open your 3D QR pass in My Tickets. Assigned ushers verify and admit you in under a second.',
  },
];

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
      <section id="about" className="landing-section container">
        <Badge tone="amber">How It Works</Badge>
        <h2 className="font-display" style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.5rem)', margin: '0.75rem 0 0' }}>
          From browse to big screen in three steps.
        </h2>
        <div className="steps-grid">
          {STEPS.map((step) => (
            <article key={step.num} className="step-card">
              <span className="font-mono" style={{ color: 'var(--color-primary)', fontSize: '0.9rem', fontWeight: 600 }}>
                {step.num}
              </span>
              <h3 className="font-display" style={{ fontSize: '1.25rem', margin: '0.6rem 0 0.4rem' }}>
                {step.title}
              </h3>
              <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.93rem' }}>
                {step.text}
              </p>
            </article>
          ))}
        </div>
      </section>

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
