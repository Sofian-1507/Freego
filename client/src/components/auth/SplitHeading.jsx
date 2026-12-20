// The main heading of a sign-in page: each character fades up once, as on the DigitalTWIN AI
// pages. It waits for the fonts, so the letters are measured in the final font, and it shows
// plain text when the visitor asks for less motion.
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { SplitText as GSAPSplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

gsap.registerPlugin(GSAPSplitText, useGSAP);

export default function SplitHeading({ text, as: Tag = 'h1', className = '', delay = 0.02, duration = 0.5 }) {
  const ref = useRef(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    document.fonts.ready.then(() => setFontsLoaded(true));
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion || !ref.current || !fontsLoaded) return;
      const split = new GSAPSplitText(ref.current, { type: 'chars', smartWrap: true, charsClass: 'split-char' });
      gsap.fromTo(
        split.chars,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration, ease: 'power3.out', stagger: delay }
      );
      return () => split.revert();
    },
    { dependencies: [text, fontsLoaded, prefersReducedMotion, delay, duration], scope: ref }
  );

  return (
    <Tag ref={ref} className={className}>
      {text}
    </Tag>
  );
}
