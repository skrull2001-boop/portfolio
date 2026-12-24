// Parti senza WebGL del kit (scroll morbido, testi che si rivelano). Usabile da qualsiasi bozza.
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// smooth scroll Lenis collegato a ScrollTrigger e al ticker GSAP (un solo orologio)
export function smoothScroll() {
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  if (reduced || !Lenis) return null;
  const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

// rivela i titoli parola per parola con GSAP quando entrano
export function revealText(sel = '[data-reveal]') {
  const { gsap } = window;
  document.querySelectorAll(sel).forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w"><span>${w}</span></span>`).join(' ');
    gsap.from(el.querySelectorAll('.w > span'), { yPercent: 110, rotate: 4, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
}
