// Seed catalog for Glow by Maria: categories, products, reviews, default settings
// plus brand-styled SVG product illustrations (replace with real photos from Admin).

export type SeedProduct = {
  name: string; cat: string; price: number; sale: number | null; stock: number; size: string; skin: string;
  shape: 'dropper' | 'jar' | 'tube' | 'bottle' | 'pump' | 'stick'; c1: string; c2: string; label: string;
  featured: number; best: number; short: string; desc: string; ingr: string; how: string;
};

export function productSvg({ shape, c1, c2, label }: Pick<SeedProduct, "shape" | "c1" | "c2" | "label">): string {
  const gold = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8a"/><stop offset=".5" stop-color="#c9971c"/><stop offset="1" stop-color="#8a6510"/></linearGradient>`;
  const body = `<linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient>`;
  const leaf = (x: number, y: number, s = 1, r = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0 C 18 -30 52 -34 70 -20 C 52 -2 24 8 0 0 Z" fill="#3f7a46"/><path d="M0 0 C 24 -12 46 -18 70 -20" stroke="#2c5a31" stroke-width="1.5" fill="none"/></g>`;
  const tag = (cx: number, y: number, w: number) => `
    <rect x="${cx - w / 2}" y="${y}" width="${w}" height="92" rx="6" fill="#fffdf8" opacity=".95"/>
    <text x="${cx}" y="${y + 38}" text-anchor="middle" font-family="Georgia,serif" font-size="30" fill="url(#g)" font-weight="bold">Glow</text>
    <text x="${cx}" y="${y + 58}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="13" fill="#2f5d34">by Maria</text>
    <text x="${cx}" y="${y + 78}" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" letter-spacing="1.5" fill="#6b5a3a">${label}</text>`;

  let shapeSvg = '';
  switch (shape) {
    case 'dropper':
      shapeSvg = `
        <rect x="232" y="88" width="36" height="70" rx="16" fill="#2b2b2b"/>
        <rect x="222" y="150" width="56" height="40" rx="6" fill="url(#g)"/>
        <rect x="190" y="186" width="120" height="210" rx="22" fill="url(#b)"/>
        <rect x="200" y="196" width="16" height="180" rx="8" fill="#fff" opacity=".35"/>
        ${tag(250, 245, 96)}`;
      break;
    case 'jar':
      shapeSvg = `
        <rect x="150" y="190" width="200" height="56" rx="10" fill="url(#g)"/>
        <rect x="160" y="200" width="180" height="6" rx="3" fill="#fff" opacity=".4"/>
        <rect x="140" y="242" width="220" height="140" rx="26" fill="url(#b)"/>
        <rect x="152" y="252" width="14" height="118" rx="7" fill="#fff" opacity=".35"/>
        ${tag(250, 266, 130)}`;
      break;
    case 'tube':
      shapeSvg = `
        <path d="M185 110 H315 L300 340 H200 Z" fill="url(#b)"/>
        <rect x="185" y="100" width="130" height="16" rx="3" fill="#e8dcc4"/>
        <rect x="215" y="340" width="70" height="56" rx="8" fill="url(#g)"/>
        <rect x="200" y="125" width="12" height="190" rx="6" fill="#fff" opacity=".35"/>
        ${tag(250, 180, 96)}`;
      break;
    case 'bottle':
      shapeSvg = `
        <rect x="222" y="86" width="56" height="54" rx="8" fill="url(#g)"/>
        <rect x="232" y="136" width="36" height="24" fill="${c1}"/>
        <path d="M200 160 Q250 150 300 160 L312 200 V380 Q312 398 294 398 H206 Q188 398 188 380 V200 Z" fill="url(#b)"/>
        <rect x="200" y="200" width="14" height="170" rx="7" fill="#fff" opacity=".35"/>
        ${tag(250, 240, 100)}`;
      break;
    case 'pump':
      shapeSvg = `
        <rect x="244" y="96" width="70" height="14" rx="6" fill="url(#g)"/>
        <rect x="240" y="104" width="20" height="50" fill="url(#g)"/>
        <rect x="222" y="150" width="56" height="34" rx="6" fill="url(#g)"/>
        <rect x="192" y="182" width="116" height="216" rx="20" fill="url(#b)"/>
        <rect x="204" y="194" width="14" height="190" rx="7" fill="#fff" opacity=".35"/>
        ${tag(250, 240, 96)}`;
      break;
    case 'stick':
      shapeSvg = `
        <path d="M222 120 Q250 92 278 120 V170 H222 Z" fill="${c2}"/>
        <rect x="214" y="168" width="72" height="40" rx="4" fill="url(#g)"/>
        <rect x="210" y="206" width="80" height="190" rx="10" fill="url(#b)"/>
        <rect x="220" y="216" width="10" height="170" rx="5" fill="#fff" opacity=".35"/>
        <text x="250" y="290" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="url(#g)" font-weight="bold" transform="rotate(-90 250 300)">Glow</text>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">
  <defs>${gold}${body}<radialGradient id="bg" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fffaf1"/><stop offset="1" stop-color="#f6eadb"/></radialGradient></defs>
  <rect width="500" height="500" fill="url(#bg)"/>
  <circle cx="250" cy="250" r="190" fill="none" stroke="url(#g)" stroke-width="1.5" opacity=".5"/>
  <ellipse cx="250" cy="410" rx="120" ry="12" fill="#000" opacity=".08"/>
  ${leaf(120, 400, 1.2, -20)}${leaf(380, 400, 1.1, 200)}
  ${shapeSvg}
  <path d="M400 110 l6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6 z" fill="url(#g)"/>
</svg>`;
}

export const categories: [string, string, string][] = [
  ['Serums', 'serums', 'Concentrated actives for targeted results.'],
  ['Moisturizers', 'moisturizers', 'Day & night creams for soft, supple skin.'],
  ['Cleansers', 'cleansers', 'Gentle face washes for a fresh start.'],
  ['Toners & Mists', 'toners', 'Balance, hydrate and prep your skin.'],
  ['Sun Care', 'sun-care', 'Everyday protection from harsh sun.'],
  ['Lip & Eye Care', 'lip-eye', 'Delicate care for delicate areas.'],
  ['Masks', 'masks', 'Weekly treats for an instant glow.'],
];

export const products: SeedProduct[] = [
  { name: 'Vitamin C Radiance Serum', cat: 'serums', price: 1450, sale: 1250, stock: 40, size: '30 ml', skin: 'All skin types, Dull skin', shape: 'dropper', c1: '#f3b04a', c2: '#ffd98a', label: 'VITAMIN C SERUM', featured: 1, best: 1,
    short: 'Brightens dull skin and fades dark spots for a luminous glow.',
    desc: 'Our signature serum with 15% stabilised Vitamin C, Ferulic Acid and Vitamin E. It visibly brightens, evens out skin tone and protects against environmental stress. Lightweight, fast-absorbing and suitable for daily use.',
    ingr: 'Aqua, Ascorbyl Glucoside (15%), Glycerin, Ferulic Acid, Tocopherol (Vitamin E), Sodium Hyaluronate, Citrus Aurantium Peel Extract, Phenoxyethanol.',
    how: 'Apply 3–4 drops on clean, dry face every morning. Follow with moisturizer and sunscreen.' },
  { name: 'Hyaluronic Hydra Serum', cat: 'serums', price: 1350, sale: null, stock: 35, size: '30 ml', skin: 'Dry skin, Dehydrated skin', shape: 'dropper', c1: '#8cc4d8', c2: '#d4eef6', label: 'HYALURONIC ACID', featured: 1, best: 0,
    short: 'Deep, multi-level hydration for plump, dewy skin.',
    desc: 'Three molecular weights of Hyaluronic Acid draw moisture into every layer of the skin, while Panthenol soothes and repairs. Skin feels instantly bouncy and smooth.',
    ingr: 'Aqua, Sodium Hyaluronate (multi-weight 2%), Panthenol (B5), Glycerin, Allantoin, Aloe Barbadensis Leaf Juice.',
    how: 'Apply 2–3 drops on damp skin morning and night, then seal with moisturizer.' },
  { name: 'Niacinamide 10% Blemish Serum', cat: 'serums', price: 1200, sale: 990, stock: 50, size: '30 ml', skin: 'Oily skin, Acne-prone skin', shape: 'dropper', c1: '#b9d7a8', c2: '#e6f3dc', label: 'NIACINAMIDE 10%', featured: 0, best: 1,
    short: 'Controls oil, minimises pores and calms breakouts.',
    desc: 'A balancing serum with 10% Niacinamide and 1% Zinc PCA. Visibly reduces the look of pores, blemishes and excess shine without drying out your skin.',
    ingr: 'Aqua, Niacinamide (10%), Zinc PCA (1%), Tamarindus Indica Seed Gum, Centella Asiatica Extract, Phenoxyethanol.',
    how: 'Apply a few drops to the entire face morning and evening before heavier creams.' },
  { name: 'Rose Glow Day Cream', cat: 'moisturizers', price: 1550, sale: null, stock: 30, size: '50 g', skin: 'Normal skin, Dry skin', shape: 'jar', c1: '#f2b8c0', c2: '#fde3e6', label: 'ROSE DAY CREAM', featured: 1, best: 1,
    short: 'Lightweight rose-infused cream for soft, glowing skin all day.',
    desc: 'Enriched with Damask rose extract, Shea butter and Squalane, this non-greasy day cream nourishes and gives your skin a healthy, radiant finish under makeup.',
    ingr: 'Aqua, Rosa Damascena Flower Water, Butyrospermum Parkii (Shea) Butter, Squalane, Glycerin, Niacinamide, Rosa Damascena Extract, Tocopherol.',
    how: 'Massage a pea-sized amount onto face and neck every morning after serum.' },
  { name: 'Overnight Repair Night Cream', cat: 'moisturizers', price: 1750, sale: 1490, stock: 25, size: '50 g', skin: 'All skin types, Mature skin', shape: 'jar', c1: '#c7a6d6', c2: '#ecdcf3', label: 'NIGHT REPAIR', featured: 1, best: 0,
    short: 'Rich overnight cream that repairs and renews while you sleep.',
    desc: 'With Bakuchiol (natural retinol alternative), Ceramides and Peptides, this cream works overnight to smooth fine lines, strengthen the skin barrier and restore radiance.',
    ingr: 'Aqua, Caprylic Triglyceride, Bakuchiol, Ceramide NP, Palmitoyl Tripeptide-1, Shea Butter, Lavandula Oil, Tocopherol.',
    how: 'Apply generously to clean face and neck every night as the last step of your routine.' },
  { name: 'Aloe Gentle Foaming Cleanser', cat: 'cleansers', price: 850, sale: null, stock: 60, size: '150 ml', skin: 'Sensitive skin, All skin types', shape: 'tube', c1: '#9fcf9a', c2: '#dff0dc', label: 'ALOE CLEANSER', featured: 0, best: 1,
    short: 'Soft foam that cleans deeply without stripping moisture.',
    desc: 'A pH-balanced, sulphate-free cleanser with Aloe Vera and Green Tea. Removes dirt, oil and light makeup while keeping your skin calm and hydrated.',
    ingr: 'Aqua, Aloe Barbadensis Leaf Juice, Cocamidopropyl Betaine, Glycerin, Camellia Sinensis Leaf Extract, Panthenol.',
    how: 'Massage onto wet face for 30–60 seconds, rinse with lukewarm water. Use morning & night.' },
  { name: 'Rice Water Brightening Face Wash', cat: 'cleansers', price: 750, sale: 650, stock: 55, size: '100 ml', skin: 'Dull skin, Normal skin', shape: 'tube', c1: '#efe6d6', c2: '#fffaf0', label: 'RICE WATER WASH', featured: 1, best: 0,
    short: 'Traditional rice water ritual for brighter, smoother skin.',
    desc: 'Fermented rice water is packed with amino acids and vitamins that gently brighten and refine skin texture. A creamy lather leaves skin clean and luminous.',
    ingr: 'Aqua, Oryza Sativa (Rice) Ferment Filtrate, Glycerin, Sodium Cocoyl Glycinate, Niacinamide, Licorice Root Extract.',
    how: 'Lather a small amount with water, massage gently and rinse thoroughly.' },
  { name: 'Rose Water Hydrating Toner', cat: 'toners', price: 690, sale: null, stock: 70, size: '200 ml', skin: 'All skin types', shape: 'bottle', c1: '#f4c2c9', c2: '#fff0f2', label: 'ROSE TONER', featured: 0, best: 1,
    short: 'Pure rose water toner that refreshes and balances.',
    desc: 'Steam-distilled rose water with Glycerin and Witch Hazel (alcohol-free) that tones, hydrates and preps skin to absorb serums better.',
    ingr: 'Rosa Damascena Flower Water, Glycerin, Hamamelis Virginiana (Witch Hazel) Water, Allantoin, Phenoxyethanol.',
    how: 'Apply with a cotton pad or pat into skin with hands after cleansing.' },
  { name: 'Sun Shield SPF 50 PA++++', cat: 'sun-care', price: 1150, sale: null, stock: 45, size: '50 ml', skin: 'All skin types', shape: 'tube', c1: '#f6d77a', c2: '#fff3c9', label: 'SPF 50 PA++++', featured: 1, best: 1,
    short: 'Weightless, no white-cast sunscreen made for humid weather.',
    desc: 'Broad-spectrum SPF 50 PA++++ protection in a light gel-cream texture. Non-sticky, sweat-resistant and perfect for Bangladesh heat. Works beautifully under makeup.',
    ingr: 'Aqua, Ethylhexyl Methoxycinnamate, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Niacinamide, Centella Asiatica Extract, Glycerin.',
    how: 'Apply generously as the last step of your morning routine. Reapply every 2–3 hours outdoors.' },
  { name: 'Honey & Shea Lip Balm', cat: 'lip-eye', price: 390, sale: 350, stock: 80, size: '4.5 g', skin: 'All skin types', shape: 'stick', c1: '#e7a35a', c2: '#f7c98b', label: 'LIP BALM', featured: 0, best: 0,
    short: 'Nourishing balm for soft, smooth, naturally pink lips.',
    desc: 'Raw honey, Shea butter and Beeswax melt into lips to heal dryness and cracks, leaving a subtle healthy sheen.',
    ingr: 'Cera Alba (Beeswax), Butyrospermum Parkii Butter, Mel (Honey), Ricinus Communis Seed Oil, Tocopherol.',
    how: 'Apply on lips as often as needed, especially before bed.' },
  { name: 'Caffeine Under-Eye Cream', cat: 'lip-eye', price: 990, sale: null, stock: 30, size: '20 g', skin: 'All skin types', shape: 'pump', c1: '#c9a98a', c2: '#efe0cf', label: 'EYE CREAM', featured: 0, best: 0,
    short: 'Reduces puffiness and dark circles for brighter eyes.',
    desc: 'Caffeine, Peptides and Vitamin K help de-puff and brighten the delicate under-eye area. Cooling, quick-absorbing texture.',
    ingr: 'Aqua, Caffeine (5%), Acetyl Hexapeptide-8, Phytonadione (Vitamin K), Sodium Hyaluronate, Glycerin.',
    how: 'Gently tap a small amount around the eye area morning and night using your ring finger.' },
  { name: 'Turmeric & Saffron Glow Mask', cat: 'masks', price: 950, sale: 820, stock: 35, size: '100 g', skin: 'Dull skin, Uneven tone', shape: 'jar', c1: '#e9b14c', c2: '#f8dc9c', label: 'GLOW MASK', featured: 1, best: 1,
    short: 'An ancient beauty ritual for instant bridal-like radiance.',
    desc: 'Inspired by traditional "holud" rituals – Turmeric, Saffron, Sandalwood and Kaolin clay detoxify and brighten for a radiant glow after just one use.',
    ingr: 'Kaolin, Curcuma Longa (Turmeric) Root Powder, Crocus Sativus (Saffron) Extract, Santalum Album (Sandalwood) Powder, Glycerin, Aqua.',
    how: 'Apply an even layer on clean skin, leave for 10–15 minutes, rinse with lukewarm water. Use 2–3 times a week.' },
];

export const reviews: [string, string, number, string][] = [
  ['vitamin-c-radiance-serum', 'Nusrat J.', 5, 'My dark spots have faded so much in just 3 weeks. Absolutely love it!'],
  ['vitamin-c-radiance-serum', 'Farzana A.', 5, 'Light texture, no stickiness. My skin is glowing.'],
  ['rose-glow-day-cream', 'Tasnim R.', 5, 'Smells heavenly and keeps my skin soft all day.'],
  ['sun-shield-spf-50-pa', 'Sadia K.', 4, 'Finally a sunscreen with no white cast. Perfect for summer.'],
  ['turmeric-saffron-glow-mask', 'Mim H.', 5, 'Used it before my cousin\'s wedding – everyone asked about my skin!'],
  ['niacinamide-10-blemish-serum', 'Rafia S.', 5, 'Helped control my oily T-zone and pimples.'],
  ['aloe-gentle-foaming-cleanser', 'Ishrat M.', 4, 'Very gentle, good for my sensitive skin.'],
];

export const defaultSettings: Record<string, string> = {
  storeName: 'Glow by Maria',
  tagline: 'Skin Care Products',
  phone: '01960470068',
  email: 'hello@ladyglamourbd.com',
  address: 'Dhaka, Bangladesh',
  instagram: 'https://www.instagram.com/glowbymaria_929',
  facebook: '',
  whatsapp: '01960470068',
  shippingInside: '70',
  shippingOutside: '130',
  freeShippingMin: '2500',
  bkashNumber: '01862652366',
  announcement: 'Cash on Delivery all over Bangladesh · Free delivery on orders over ৳2,500',
};
