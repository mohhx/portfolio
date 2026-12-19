import Contact from '@/components/Contact';
import { CONTACT } from '@/lib/contact';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  title: 'Contact',
  description: `${CONTACT.closing[0]} ${CONTACT.closing[1]} ${CONTACT.email}`,
  path: '/contact',
});

/** /contact — the same room as the homepage's last section, on its own. */
export default function ContactPage() {
  return <Contact standalone />;
}
