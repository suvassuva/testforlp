export const goldPriceArticle = {
  slug: '81-gram-gold-price-today',
  title: '81 Gram Gold Price Today: Live IBJA Rate & Exact Cash Value',
  description:
    'See the indicative value of 81 grams of gold across 24K, 22K, 18K and 14K purity, plus the resale formula and a practical seller checklist.',
  category: 'Gold Rate',
  author: 'Attica Gold',
  publishedAt: 'May 2026 rate snapshot',
  readingTime: '6 min read',
  image: {
    url: '/images/81-gram-gold-price-today.png',
    alt: '81 Gram Gold Price Today',
  },
  sourceUrl: 'https://www.atticagoldcompany.com/81-gram-gold-price-today/',
  referenceRate: '₹15,250/g',
  rates: [
    { purity: '24K', hallmark: '999', rate: '₹15,250', value: '₹12,35,250' },
    { purity: '22K', hallmark: '916', rate: '₹13,965', value: '₹11,31,165' },
    { purity: '18K', hallmark: '750', rate: '₹11,437.50', value: '₹9,26,438' },
    { purity: '14K', hallmark: '585', rate: '₹8,921.25', value: '₹7,22,621' },
  ],
  faqs: [
    {
      question: 'What is the 81 gram gold price at this reference rate?',
      answer:
        'At the source article’s ₹15,250 per gram 24K reference, 81g is worth approximately ₹12,35,250 in 24K and ₹11,31,165 in 22K before any disclosed non-gold deductions.',
    },
    {
      question: 'How is the value of 81 grams calculated?',
      answer:
        'Multiply 81 by the purity fraction and the 24K reference rate. For 22K, the calculation is 81 × 0.916 × ₹15,250 = ₹11,31,165.',
    },
    {
      question: 'Can I sell gold without the original purchase bill?',
      answer:
        'An original purchase bill may not always be required, but valid identity documents and the buyer’s KYC checks are required. Confirm the exact documentation with your chosen branch before visiting.',
    },
    {
      question: 'Does damage reduce the gold value?',
      answer:
        'Scratches or a broken design do not change the amount of gold in an item. The final offer depends on tested purity, net gold weight and the applicable rate at evaluation time.',
    },
  ],
} as const
