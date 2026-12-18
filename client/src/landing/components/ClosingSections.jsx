import { Link } from 'react-router-dom';
import { landingContent, AUTHOR_NAME, REPO_URL } from '../data/content';
import useMagneticHover from '../hooks/useMagneticHover';

export default function ClosingSections({ reducedMotion }) {
  const { trust, finalCta, footer } = landingContent;
  const primaryRef = useMagneticHover(!reducedMotion);
  return (
    <div className="landing-closing landing-reserve-closing">
      <section className="landing-trust landing-reserve-trust" aria-labelledby="landing-trust-title">
        <div className="landing-trust-content">
          <p className="landing-kicker">{trust.eyebrow}</p>
          <h2 id="landing-trust-title">{trust.title}</h2>
          <ul>{trust.points.map((point) => <li key={point}><span aria-hidden="true">✓</span>{point}</li>)}</ul>
        </div>
      </section>
      <section className="landing-final-cta landing-reserve-cta" aria-labelledby="landing-final-cta-title">
        <div className="landing-final-glow" aria-hidden="true" />
        <div className="landing-final-content">
          <p className="landing-kicker">{finalCta.eyebrow}</p>
          <h2 id="landing-final-cta-title">{finalCta.title}</h2>
          <p>{finalCta.description}</p>
          <div className="landing-final-actions"><Link ref={primaryRef} className="landing-button" to="/register">{finalCta.primary}<span aria-hidden="true">↗</span></Link><Link className="landing-button-secondary" to="/login">{finalCta.secondary}</Link></div>
        </div>
      </section>
      <footer className="landing-footer landing-reserve-footer">
        <span>{footer.copyright}</span>
        <span>{footer.technologyLabel}</span>
        {AUTHOR_NAME && <span>{footer.authorPrefix} {AUTHOR_NAME}</span>}
        {REPO_URL && <a href={REPO_URL}>{footer.repository}</a>}
      </footer>
    </div>
  );
}
