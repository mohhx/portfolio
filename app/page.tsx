import Hero from '@/components/Hero';
import SelectedWorks from '@/components/SelectedWorks';
import AboutTeaser from '@/components/AboutTeaser';
import Contact from '@/components/Contact';
import SectionIndicator from '@/components/SectionIndicator';

// Homepage: one continuous scroll. Sections declare themselves with
// data-section / data-title; SectionIndicator tracks them.
//   01 Intro · 02 Selected Works · 03 My Journey · 04 Contact
export default function Home() {
  return (
    <main id="top">
      <SectionIndicator />
      <Hero />
      <SelectedWorks />
      <AboutTeaser />
      <Contact />
    </main>
  );
}
