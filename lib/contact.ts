/**
 * Contact — the one place these live. Change them here and the homepage
 * room and the /contact page both follow.
 */
export const CONTACT = {
  email: 'dragneelmuhammad@gmail.com',
  /** one serif line above the address */
  closing: ['The best projects start with', 'a short email.'] as [string, string],
  socials: [
    { label: 'Instagram', handle: '@dragneel_moh', href: 'https://instagram.com/dragneel_moh' },
    { label: 'Snapchat', handle: '@dragneel_m', href: 'https://snapchat.com/add/dragneel_m' },
    // assumed Nigerian number (+234); change the country code here if not
    { label: 'WhatsApp', handle: '+234 703 441 9256', href: 'https://wa.me/2347034419256' },
  ],
  station: {
    city: 'Kaduna, Nigeria',
    zone: 'WAT',
    offset: 'UTC+01:00',
  },
  footer: {
    wordmark: 'MOH',
    line: 'Developer × Designer',
  },
} as const;
