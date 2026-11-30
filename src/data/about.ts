/** Text of the "À propos" page, as written on the current site. */
export const ABOUT = {
  eyebrow: 'À propos de Nord Kyn',
  title: 'Votre partenaire pour la pratique dentaire.',
  intro: [
    'Chez NORD KYN, nous sommes passionnés par l’amélioration des soins dentaires grâce à des équipements de haute qualité.',
    'Nous nous engageons à fournir aux professionnels de la santé dentaire les outils et matériaux les plus fiables et innovants pour offrir les meilleurs soins à leurs patients.',
  ],
  image: { src: '/img/about/apropos.webp', alt: 'Marques et partenaires de Nord Kyn' },
};

export const PILLARS = [
  {
    eyebrow: 'Notre mission',
    title: 'Rendre la qualité accessible aux professionnels.',
    text: [
      'Notre mission est simple : rendre les équipements dentaires de qualité accessibles à toutes les cliniques et laboratoires, tout en garantissant un service client irréprochable.',
      'Nous travaillons avec des marques reconnues et des partenaires de confiance pour vous offrir des produits qui répondent aux normes les plus strictes de l’industrie dentaire.',
    ],
    icon: 'shield',
  },
  {
    eyebrow: 'Nos solutions',
    title: 'Des équipements adaptés à chaque besoin.',
    text: [
      'Nous offrons une large gamme de produits, allant des fauteuils dentaires aux consommables spécialisés, en passant par les autoclaves et les instruments de précision.',
      'Notre équipe est dédiée à vous accompagner dans le choix des équipements qui répondent à vos besoins spécifiques et à ceux de vos patients.',
    ],
    icon: 'support',
  },
  {
    eyebrow: 'Nord Kyn',
    title: 'Plus qu’une boutique, un partenaire de confiance.',
    text: [
      'NORD KYN, c’est plus qu’une simple boutique. C’est un partenaire de confiance pour votre pratique dentaire, avec un service personnalisé et des solutions adaptées à chaque étape de votre activité.',
    ],
    icon: 'handshake',
  },
] as const;

/** The four kinds of request on the contact page. */
export const SERVICES = [
  {
    title: 'Retour client',
    text: 'Vous avez utilisé nos produits ? Partagez vos retours ou suggestions, nous sommes toujours à l’écoute pour améliorer nos services.',
    icon: 'spark',
  },
  {
    title: 'Services aux professionnels',
    text: 'Cabinets dentaires, cliniques, distributeurs… Contactez-nous pour vos besoins spécifiques, devis personnalisés ou commandes en gros.',
    icon: 'handshake',
  },
  {
    title: 'Questions de facturation',
    text: 'Un souci avec une commande ou une facture ? Notre équipe vous répond rapidement pour résoudre le problème.',
    icon: 'receipt',
  },
  {
    title: 'Demandes générales',
    text: 'Besoin d’informations sur un produit, un délai de livraison, un partenariat ? N’hésitez pas à nous écrire.',
    icon: 'mail',
  },
] as const;
