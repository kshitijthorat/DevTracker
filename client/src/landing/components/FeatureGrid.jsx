import { motion } from 'motion/react';
import { Bell, Bug, Check, Clock3, GitPullRequest, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { landingContent } from '../data/content';

function revealProps(reducedMotion, delay = 0) {
  return reducedMotion ? {} : { initial: { opacity: 0, y: 14 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.42, delay } };
}

function Glyph({ type }) {
  const icons = { blockers: Bug, reviews: GitPullRequest, criteria: Check, flow: Clock3, notifications: Bell, impact: LockKeyhole, 'ticket-keys': KeyRound, readiness: ShieldCheck };
  const Icon = icons[type] || Check;
  return <Icon size={19} strokeWidth={1.7} aria-hidden="true" />;
}

function FeatureVisual({ item, content, reducedMotion }) {
  if (item.type === 'blockers') return (
    <div className="landing-visual-blocker">
      <span className="landing-feature-status landing-feature-status-blocked">{content.statuses.blocked}</span>
      <motion.span className="landing-feature-status landing-feature-status-stalled" animate={reducedMotion ? undefined : { opacity: [1, 0.72, 1], scale: [1, 1.025, 1] }} transition={reducedMotion ? { duration: 0 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>{content.statuses.stalled} · {item.value}</motion.span>
      <small>{item.detail}{item.sampleData ? ` · ${content.sampleData}` : ''}</small>
    </div>
  );

  if (item.type === 'reviews') return (
    <div className="landing-review-bars">
      <span className="landing-feature-sample">{content.sampleData}</span>
      {item.bars.map((amount, index) => <div className="landing-review-bar-row" key={index}><span>{content.reviewAges[index]}</span><span className="landing-review-bar-track"><motion.span initial={reducedMotion ? false : { scaleX: 0 }} whileInView={reducedMotion ? undefined : { scaleX: amount / 100 }} viewport={{ once: true }} style={reducedMotion ? { transform: `scaleX(${amount / 100})` } : undefined} /></span></div>)}
    </div>
  );

  if (item.type === 'criteria') return (
    <div className="landing-feature-checklist"><span className="landing-feature-sample">{content.sampleData}</span><ul>{item.criteriaItems.map((label, index) => <motion.li key={label} initial={reducedMotion ? false : { opacity: 0, x: -5 }} whileInView={reducedMotion ? undefined : { opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.12, duration: 0.25 }}><motion.span aria-hidden="true" initial={reducedMotion ? false : { opacity: 0, scale: 0.7 }} whileInView={reducedMotion ? undefined : { opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: index * 0.12 + 0.08, duration: 0.2 }}><Check size={14}/></motion.span>{label}</motion.li>)}</ul></div>
  );

  if (item.type === 'flow') return (
    <div className="landing-feature-flow"><span className="landing-feature-sample">{content.sampleData}</span><svg viewBox="0 0 150 82" role="img" aria-label={content.flowVisualLabel}><path className="landing-flow-chart-grid" d="M2 18H148M2 42H148M2 66H148"/><motion.path className="landing-flow-chart-line" d={item.linePath} pathLength="1" initial={reducedMotion ? false : { strokeDashoffset: 1 }} whileInView={reducedMotion ? undefined : { strokeDashoffset: 0 }} viewport={{ once: true }} style={reducedMotion ? { strokeDashoffset: 0 } : undefined} /></svg><span>{item.detail}</span></div>
  );

  if (item.type === 'notifications') return (
    <div className="landing-feature-notification"><motion.span className="landing-feature-bell" animate={reducedMotion ? undefined : { y: [0, -3, 0], opacity: [1, 0.85, 1] }} transition={reducedMotion ? { duration: 0 } : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}><Bell size={24} aria-hidden="true"/><motion.b aria-hidden="true" initial={reducedMotion ? false : { opacity: 0, scale: 0.5 }} whileInView={reducedMotion ? undefined : { opacity: 1, scale: 1 }} viewport={{ once: true }}>{content.notificationDot}</motion.b></motion.span><span>{item.value}</span></div>
  );

  if (item.type === 'impact') return (
    <div className="landing-feature-private" tabIndex="0" aria-label={item.value}>
      <span className="landing-private-prompt">{item.value}</span>
      <div className="landing-private-values" aria-hidden="true">{item.privateLabels.map((label) => <span key={label}><small>{label}</small><b>•••</b></span>)}</div>
      <span className="landing-private-lock"><LockKeyhole size={14} aria-hidden="true"/>{content.privateHint}</span>
    </div>
  );

  if (item.type === 'readiness') return (
    <div className="landing-feature-readiness"><span className="landing-feature-sample">{content.sampleData}</span>{item.checks.map((check) => <span className="landing-feature-readiness-check" key={check}><Check size={13} aria-hidden="true"/>{check}</span>)}<small>{item.highSeverityNote}</small></div>
  );

  return <div className="landing-feature-ticket"><KeyRound size={17} aria-hidden="true"/><code>{item.value}</code><span>{item.detail}</span></div>;
}

export default function FeatureGrid({ reducedMotion }) {
  const { features, accessibility } = landingContent;

  function moveSpotlight(event) {
    if (reducedMotion || !window.matchMedia('(min-width: 761px) and (pointer: fine)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--spot-x', `${event.clientX - bounds.left - 210}px`);
    event.currentTarget.style.setProperty('--spot-y', `${event.clientY - bounds.top - 210}px`);
  }

  function clearSpotlight(event) {
    event.currentTarget.style.removeProperty('--spot-x');
    event.currentTarget.style.removeProperty('--spot-y');
  }

  return (
    <section className="landing-features landing-reserve-features" id={features.id} aria-labelledby="landing-features-title">
      <div className="landing-section-heading">
        <p className="landing-kicker">{features.eyebrow}</p>
        <h2 id="landing-features-title">{features.title}</h2>
        <p>{features.description}</p>
      </div>
      <div className="landing-feature-grid" aria-label={accessibility.features}>
        {features.cards.map((item, index) => <motion.article className={`landing-feature-card landing-feature-card-${item.type}`} key={item.id} {...revealProps(reducedMotion, Math.min(index % 4, 3) * 0.06)} onPointerMove={moveSpotlight} onPointerLeave={clearSpotlight}>
          <span className="landing-feature-spotlight" aria-hidden="true" />
          <div className="landing-feature-icon"><Glyph type={item.type}/></div>
          <h3>{item.title}</h3>
          <p className="landing-feature-description">{item.description}</p>
          <FeatureVisual item={item} content={features} reducedMotion={reducedMotion} />
        </motion.article>)}
      </div>
    </section>
  );
}
