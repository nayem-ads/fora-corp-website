// Single source of truth for business facts. Bracketed values are placeholders
// from the Figma design, to be replaced with the client's real information.
export const SITE = {
  name: 'FORA Restoration',
  legalName: 'FORA Restoration',
  tagline: 'Restoration Specialists',
  summary: 'General contractor for exterior building restoration in New York City.',
  phone: '718 785-7003',
  phoneHref: 'tel:+17187857003',
  email: 'info@foracorp.com',
  address: {
    street: '1318 Oak Point Ave',
    city: 'Bronx',
    region: 'NY',
    postalCode: '10474',
    full: '1318 Oak Point Ave, Bronx, New York 10474',
  },
  serviceArea: 'Tri-State Area',
  hours: '9 AM to 5 PM',
  // Social accounts do not exist yet. Add { label, href } entries here and the footer column returns.
  social: [] as { label: string; href: string }[],
};

// Hero film. Drop the client's WebBanner.mp4 into /public/video/ and set this to
// '/video/hero.mp4'. While null, the hero shows the still photo and hides "Play the film".
export const HERO_VIDEO: string | null = null;

// Phone-only hero film (vertical, muted, looping). Shown below 768px; desktop keeps the photo.
export const HERO_VIDEO_MOBILE: string | null = '/video/hero-mobile.mp4';

// FormSubmit (https://formsubmit.co): no API key. The first submission sends a
// one-time activation email to LEAD_EMAIL; click it and forms start delivering.
export const LEAD_EMAIL = 'nayem.adsmanager@gmail.com';
export const FORM_ENDPOINT = `https://formsubmit.co/${LEAD_EMAIL}`;

export const SERVICES = [
  { id: 'facade', label: 'Building envelope', href: '/facade-restoration/' },
  { id: 'garage', label: 'Structural parking repairs', href: '/parking-garage-restoration/' },
  { id: 'roofing', label: 'Waterproofing & roofing', href: '/roofing-waterproofing/' },
] as const;

// Service area shown in the footer and contact blocks: the Tri-State Area.
export const BOROUGHS = ['New York', 'New Jersey', 'Connecticut'];
export const AREA_SERVED = BOROUGHS.map((name) => ({ '@type': 'State', name }));

export const NAV = [
  { label: 'Services', href: '/#services' },
  { label: 'Projects', href: '/projects/' },
  { label: 'About', href: '/about/' },
  { label: 'Suppliers', href: '/about/#suppliers' },
  { label: 'Contact', href: '/contact/' },
] as const;

// Header "Services" menu: the service pages plus emergency service.
export const SERVICE_MENU = [
  ...SERVICES.map((s) => ({ label: s.label, href: s.href })),
  { label: 'Emergency service', href: '/emergency-service/' },
];

export const PAGES = [
  '/', '/facade-restoration/', '/parking-garage-restoration/', '/roofing-waterproofing/',
  '/projects/', '/emergency-service/', '/about/', '/contact/',
];
