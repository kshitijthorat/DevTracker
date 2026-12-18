import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';

export default function Navbar({ content, scrollState, progressRef, reducedMotion }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuLabel = menuOpen ? content.closeMenu : content.openMenu;
  const transition = reducedMotion ? { duration: 0 } : { duration: 0.18 };

  return (
    <>
      <div className="landing-scroll-progress" aria-hidden="true"><span ref={progressRef} /></div>
      <header
        className={`landing-nav ${scrollState.scrolled ? 'landing-nav-scrolled' : ''} ${scrollState.visible || menuOpen ? '' : 'landing-nav-hidden'}`}
        inert={!scrollState.visible && !menuOpen}
        aria-hidden={!scrollState.visible && !menuOpen}
      >
        <nav className="landing-nav-inner" aria-label={content.navigationLabel}>
          <Link className="landing-brand" to="/" aria-label={content.brand}>
            <img src="/devtrack-logo.svg" alt="" aria-hidden="true" />
            <span>{content.brand}</span>
          </Link>
          <div className="landing-nav-links">
            {content.navigation.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
          </div>
          <div className="landing-nav-actions">
            <Link className="landing-sign-in" to="/login">{content.signIn}</Link>
            <Link className="landing-button landing-button-small" to="/register">{content.getStarted}</Link>
          </div>
          <button
            className="landing-menu-toggle"
            type="button"
            aria-label={menuLabel}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true" /><span aria-hidden="true" />
          </button>
        </nav>
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="landing-mobile-menu"
              className="landing-mobile-menu"
              initial={reducedMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={transition}
            >
              {content.navigation.map((item) => <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>)}
              <Link to="/login" onClick={() => setMenuOpen(false)}>{content.signIn}</Link>
              <Link className="landing-button" to="/register" onClick={() => setMenuOpen(false)}>{content.getStarted}</Link>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
