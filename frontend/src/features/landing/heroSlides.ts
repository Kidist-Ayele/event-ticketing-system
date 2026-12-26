export interface HeroSlide {
  eyebrow: string;
  line1: string;
  line2Prefix: string;
  line2Accent: string;
  subtitle: string;
  ctaLabel: string;
  ctaTo: string;
  spotColor: string;
  chairYaw: number;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    eyebrow: 'Your cinema experience starts here',
    line1: 'More than',
    line2Prefix: 'just a ',
    line2Accent: 'movie.',
    subtitle: 'Discover movies, live football, and unforgettable big-screen experiences in Addis Ababa.',
    ctaLabel: 'Explore Screenings',
    ctaTo: '/events',
    spotColor: '#ffb95f',
    chairYaw: -0.34,
  },
  {
    eyebrow: 'Live Champions League & Premier League',
    line1: 'Feel every',
    line2Prefix: 'goal ',
    line2Accent: 'live.',
    subtitle: 'Giant 4K screens, stadium sound, and instant QR passes so you never miss kickoff.',
    ctaLabel: 'Browse Football Nights',
    ctaTo: '/events?category=football',
    spotColor: '#4ade80',
    chairYaw: -0.18,
  },
  {
    eyebrow: 'Back-to-back trilogy nights',
    line1: 'Stories till',
    line2Prefix: 'early ',
    line2Accent: 'dawn.',
    subtitle: 'Curated midnight marathons, indie director Q&As, and deep velvet seating.',
    ctaLabel: 'See Marathons',
    ctaTo: '/events?category=marathon',
    spotColor: '#f87171',
    chairYaw: -0.48,
  },
];
