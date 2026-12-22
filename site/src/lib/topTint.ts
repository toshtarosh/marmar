import { useEffect } from 'react';
import { DARK_BG, DAY_BAR, DAY_BG } from './theme';

/** Shisha sarlavha ko'k bosh qism (.nq-hero) ustida turganda yozuvlari oq, pastga aylantirilganda to'q bo'ladi (body.kok).
 *  Telefon holat qatori rangi (theme-color) ham shunga moslanadi. `key` — sahifa almashganini bildiradi. */
export function useTopTint(dark: boolean, ready: boolean, key: string) {
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const hero = document.querySelector('.nq-hero');
      const bar = document.querySelector<HTMLElement>('.n-header');
      const on = !!(hero && bar && hero.getBoundingClientRect().top < bar.offsetHeight && hero.getBoundingClientRect().bottom > bar.offsetHeight - 6);
      document.body.classList.toggle('kok', on);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? DARK_BG : on ? DAY_BAR : DAY_BG);
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', later);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', later);
      window.removeEventListener('resize', later);
      document.body.classList.remove('kok');
    };
  }, [dark, ready, key]);
}
