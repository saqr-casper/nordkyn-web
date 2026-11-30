export const SITE = {
  name: 'Nord Kyn',
  tagline: 'Matériel dentaire et consommables',
  title: 'Nord Kyn — Fournitures dentaires',
  description:
    'Nord Kyn, votre source de confiance pour le matériel dentaire et les consommables essentiels : matériel, consommables et équipements dentaires pour les professionnels, à Témara.',
  footer: 'Votre source de confiance pour le matériel dentaire et les consommables essentiels.',
  footer2: 'NORD KYN accompagne les professionnels de la santé bucco-dentaire avec des produits adaptés à leurs besoins.',
};

export const CONTACT = {
  street: 'RDC, Appt n°3, Riad, Imm Ghita',
  district: 'Secteur 1',
  city: 'Témara',
  email: 'nordkyn.dentaire@gmail.com',
  support: 'support@nordkyn.ma',
  tel: '0537 60 63 63',
  telHref: 'tel:0537606363',
  telIntl: '+212537606363',
  /** From the shop's Google Maps listing. */
  geo: { lat: 33.9416379, lng: -6.900557 },
  maps: 'https://www.google.com/maps/place/Nord+Kyn+mat%C3%A9riel+dentaire+et+consommables/@33.9416379,-6.900557,17z/data=!3m1!4b1!4m6!3m5!1s0xda7134d01a38ad1:0x7cf85d97fcd12f01!8m2!3d33.9416379!4d-6.900557!16s%2Fg%2F11jzxc_3s6',
};

/** Opening hours as listed in the current site's footer. */
export const HOURS = [
  { days: 'Lundi – Vendredi', time: '9:00 – 18:00' },
  { days: 'Samedi', time: '10:00 – 14:00' },
];

export const SOCIAL = [
  { name: 'Facebook', href: 'https://www.facebook.com/people/Nord-Kyn-dentaire/100087753926270/' },
  { name: 'Instagram', href: 'https://www.instagram.com/nordkyn.dentaire/' },
];

export const NAV = [
  { label: 'Accueil', href: '/' },
  { label: 'Catégories', href: '/#categories', mega: true },
  { label: 'Produits', href: '/#produits' },
  { label: 'À propos', href: '/a-propos.html' },
  { label: 'Contact', href: '/contact.html' },
];

export const COMPANY_LINKS = [
  { label: 'À propos', href: '/a-propos.html' },
  { label: 'Centre de Support', href: '/support.html' },
  { label: 'Conditions Générales de Vente', href: '/cgv.html' },
  { label: 'Contact', href: '/contact.html' },
  { label: 'Politique de Confidentialité', href: '/confidentialite.html' },
];

/** Payment and delivery, as stated in the terms of sale. */
export const ORDERING = [
  {
    title: 'Ajoutez au panier',
    text: 'Parcourez nos catégories, comparez et ajoutez vos produits au panier en un clic.',
  },
  {
    title: 'Vos coordonnées',
    text: 'Remplissez vos coordonnées afin que nous puissions traiter votre commande et organiser la livraison.',
  },
  {
    title: 'Livraison et paiement',
    text: 'Livraison à l’adresse indiquée. Règlement en ligne par carte bancaire via CMI ou à la livraison.',
  },
];
