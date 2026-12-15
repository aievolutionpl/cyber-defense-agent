'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { asset, github, type Locale } from '@/lib/config';
import { Mark } from './ui';

const sections = [
  {id:'agents', pl:'Obsługiwani agenci', en:'Supported agents'},
  {id:'missions', pl:'Zakres przeglądu', en:'Review scope', primary:true},
  {id:'scan', pl:'Jak to działa', en:'How it works', primary:true},
  {id:'report', pl:'Raport', en:'Report', primary:true},
  {id:'control', pl:'Zgody i dane', en:'Permissions & data'},
  {id:'model', pl:'Wybór modelu', en:'Model options'},
  {id:'install', pl:'Instalacja', en:'Setup', primary:true},
  {id:'faq', pl:'Pytania', en:'FAQ', primary:true},
];

function watchHash(change: () => void) {
  window.addEventListener('hashchange', change);
  return () => window.removeEventListener('hashchange', change);
}
const readHash = () => window.location.hash;
const serverHash = () => '';

export function Navigation({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [active, setActive] = useState('');
  const fragment = useSyncExternalStore(watchHash, readHash, serverHash);
  const menu = useRef<HTMLButtonElement>(null);
  const pl = locale === 'pl';
  useEffect(() => {
    const update = () => setMotionPaused(document.documentElement.dataset.motion !== 'running');
    window.addEventListener('agent-build:motion', update); update();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id);
        else setActive(previous => previous === entry.target.id ? '' : previous);
      }
    }, {rootMargin:'-12% 0px -70% 0px'});
    for (const section of sections) {
      const target = document.getElementById(section.id);
      if (target) observer.observe(target);
    }
    const desktop = window.matchMedia('(min-width: 951px)');
    const closeOnResize = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', closeOnResize);
    return () => {
      window.removeEventListener('agent-build:motion', update);
      desktop.removeEventListener('change', closeOnResize);
      observer.disconnect();
    };
  }, []);

  function selectSection(id: string) {
    setOpen(false);
    const heading = document.getElementById(id)?.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      requestAnimationFrame(() => heading.focus({preventScroll: true}));
    }
  }
  const toggleMotion = () => window.dispatchEvent(new Event('cda:toggle-motion'));

  return (
    <header className="site-header" onKeyDown={event => {
      if (open && event.key === 'Escape') { setOpen(false); menu.current?.focus(); }
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <div className="nav-shell">
        <a href="#main" className="brand" aria-label="Cyber Defense Agent" onClick={() => setOpen(false)}>
          <Mark small /><span>cyber<span className="brand-light">defense</span><small>AI EVOLUTION POLSKA</small></span>
        </a>
        <nav className="desktop-nav" aria-label={pl ? 'Nawigacja główna' : 'Main navigation'}>
          {sections.filter(section => section.primary).map(s => (
            <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? 'location' : undefined}>{s[locale]}</a>
          ))}
        </nav>
        <div className="nav-actions">
          <button className="motion-toggle" type="button" aria-label={pl ? 'Wstrzymaj animacje' : 'Pause animations'} aria-pressed={motionPaused} onClick={toggleMotion}>
            {pl ? (motionPaused ? 'Ruch wyłączony' : 'Ruch włączony') : (motionPaused ? 'Motion off' : 'Motion on')}
          </button>
          <nav className="locale-switch" aria-label={pl ? 'Język' : 'Language'}>
            {(['pl', 'en'] as const).map(lang => <a key={lang} href={asset(lang === 'pl' ? '/' : '/en/') + (fragment || (active ? '#' + active : ''))}
              aria-label={lang === 'pl' ? 'Polski' : 'English'} hrefLang={lang} lang={lang} aria-current={locale === lang ? 'page' : undefined}>{lang.toUpperCase()}</a>)}
          </nav>
          <a className="nav-github" href={github()}>GitHub<ArrowUpRight size={15} aria-hidden="true" /></a>
          <button ref={menu} className="menu-button" type="button" aria-expanded={open} aria-controls="mobile-menu"
            aria-label={pl ? 'Menu nawigacji' : 'Navigation menu'} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <nav id="mobile-menu" className="mobile-nav" hidden={!open} aria-label={pl ? 'Menu mobilne' : 'Mobile menu'}>
        {sections.map(s => (
          <a key={s.id} href={`#${s.id}`} onClick={() => selectSection(s.id)} aria-current={active === s.id ? 'location' : undefined}>
            {s[locale]}<ArrowUpRight size={16} aria-hidden="true" />
          </a>
        ))}
        <button className="motion-toggle motion-menu" type="button" aria-pressed={motionPaused} onClick={toggleMotion}
          aria-label={pl ? 'Wstrzymaj animacje' : 'Pause animations'}>
          {pl ? (motionPaused ? 'Wznów animacje' : 'Wstrzymaj animacje') : (motionPaused ? 'Resume animations' : 'Pause animations')}
        </button>
      </nav>
    </header>
  );
}
