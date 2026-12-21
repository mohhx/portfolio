// Applies a saved night skin before the first paint of a hard load, so a
// returning visitor never sees the day page flash (see AboutSkin.tsx for
// arrival by client navigation).
const APPLY_SKIN =
  "try{if(localStorage.getItem('moh:about-skin')==='night')document.documentElement.dataset.skin='night'}catch(e){}";

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: APPLY_SKIN }} />
      {children}
    </>
  );
}
