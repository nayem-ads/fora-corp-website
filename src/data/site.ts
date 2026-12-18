// Single source of truth for business facts. Bracketed values are placeholders
// from the Figma design, to be replaced with the client's real information.
export const SITE = {
  name: 'FORA Corp',
  legalName: 'FORA Corp',
  tagline: 'Restoration Specialists',
  summary: 'General contractor for exterior building restoration in New York City.',
  phone: '718 785-7003',
  phoneHref: 'tel:+17187857003',
  email: 'office@foracorp.com',
  address: {
    street: '434 Bryant Ave',
    city: 'Bronx',
    region: 'NY',
    postalCode: '10474',
    full: '434 Bryant Ave, Bronx, New York 10474',
  },
  serviceArea: 'All five boroughs and Connecticut',
  social: [
    { label: '[Instagram]', href: '#' },
    { label: '[LinkedIn]', href: '#' },
    { label: '[Facebook]', href: '#' },
  ],
};

// Hero film. Drop the client's WebBanner.mp4 into /public/video/ and set this to
// '/video/hero.mp4'. While null, the hero shows the still photo and hides "Play the film".
export const HERO_VIDEO: string | null = null;

// FormSubmit (https://formsubmit.co): no API key. The first submission sends a
// one-time activation email to LEAD_EMAIL; click it and forms start delivering.
export const LEAD_EMAIL = 'nayem.adsmanager@gmail.com';
export const FORM_ENDPOINT = `https://formsubmit.co/${LEAD_EMAIL}`;

export const SERVICES = [
  { id: 'facade', label: 'Facade restoration' },
  { id: 'garage', label: 'Parking garage restoration' },
  { id: 'roofing', label: 'Roofing' },
  { id: 'consultation', label: 'Restoration consultations' },
] as const;

export const BOROUGHS = ['Manhattan', 'Brooklyn', 'Queens', 'The Bronx', 'Staten Island', 'Connecticut'];

// Home-page anchors (inner pages come later).
export const NAV = [
  { label: 'Services', href: '/#services' },
  { label: 'Projects', href: '/#projects' },
  { label: 'About', href: '/#about' },
  { label: 'Team', href: '/#team' },
  { label: 'Suppliers', href: '/#suppliers' },
  { label: 'Contact', href: '/#contact' },
] as const;
