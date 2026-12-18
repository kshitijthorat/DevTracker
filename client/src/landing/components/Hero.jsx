import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useMotionValue, useSpring } from 'motion/react';
import { Link } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import useMagneticHover from '../hooks/useMagneticHover';

gsap.registerPlugin(useGSAP);
const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 52;

function getHealthBand(score, content) {
  if (score >= content.healthBandThresholds.healthy) return { label: content.healthy, color: '#34D399' };
  if (score >= content.healthBandThresholds.moderateRisk) return { label: content.moderateRisk, color: '#FBBF24' };
  return { label: content.atRisk, color: '#FB7185' };
}

function useCountUp(target, reducedMotion, active) {
  const [score, setScore] = useState(reducedMotion ? target : 0);
  useGSAP(() => {
    if (reducedMotion) {
      setScore(target);
      return;
    }
    if (!active) return;
    const counter = { value: 0 };
    gsap.to(counter, {
      value: target,
      duration: 1.35,
      ease: 'power2.out',
      onUpdate: () => setScore(Math.round(counter.value))
    });
  }, { dependencies: [active, reducedMotion, target], revertOnUpdate: true });
  return score;
}

function HealthGauge({ score, content, reducedMotion }) {
  const band = getHealthBand(score, content);
  const finalOffset = GAUGE_CIRCUMFERENCE * (1 - content.sampleScore / 100);
  return (
    <div className="landing-gauge-wrap">
      <svg className="landing-gauge" viewBox="0 0 128 128" role="img" aria-label={content.accessibility.scoreGauge}>
        <circle className="landing-gauge-track" cx="64" cy="64" r="52" />
        {reducedMotion ? (
          <circle className="landing-gauge-value" cx="64" cy="64" r="52" stroke={band.color} strokeDasharray={GAUGE_CIRCUMFERENCE} strokeDashoffset={finalOffset} />
        ) : (
          <motion.circle
            className="landing-gauge-value"
            cx="64"
            cy="64"
            r="52"
            stroke={band.color}
            strokeDasharray={GAUGE_CIRCUMFERENCE}
            initial={{ strokeDashoffset: GAUGE_CIRCUMFERENCE }}
            whileInView={{ strokeDashoffset: finalOffset }}
            viewport={{ once: true }}
            transition={{ duration: 1.35, ease: 'easeOut' }}
          />
        )}
      </svg>
      <div className="landing-gauge-copy"><strong>{score}</strong><span>{band.label}</span></div>
    </div>
  );
}

function TicketChip({ ticket, content, index, reducedMotion }) {
  const badge = ticket.status === 'blocked' ? content.blocked : content.stalled;
  const chip = (
    <div className={`landing-ticket-chip landing-ticket-chip-${index + 1}`}>
      <span className="landing-ticket-key">{ticket.key}</span>
      <span className={`landing-ticket-badge landing-ticket-badge-${ticket.status}`}>{badge}</span>
    </div>
  );
  if (reducedMotion) return chip;
  return (
    <motion.div className={`landing-ticket-float landing-ticket-float-${index + 1}`} animate={{ y: [0, -5, 0] }} transition={{ duration: 3.2 + index * 0.4, repeat: Infinity, ease: 'easeInOut', delay: index * 0.3 }}>
      {chip}
    </motion.div>
  );
}

function DashboardPreview({ content, reducedMotion }) {
  const gaugeRef = useRef(null);
  const scoreInView = useInView(gaugeRef, { once: true });
  const animatedScore = useCountUp(content.sampleScore, reducedMotion, scoreInView);
  return (
    <>
      <div className="landing-dashboard-topline">
        <div className="landing-dashboard-title"><span className="landing-status-dot" aria-hidden="true"/><span>{content.previewLabel}</span></div>
        <span className="landing-sample-label">{content.sampleData}</span>
      </div>
      <div className="landing-dashboard-project">{content.projectName}</div>
      <div className="landing-dashboard-main">
        <div className="landing-score-panel" ref={gaugeRef}>
          <HealthGauge score={reducedMotion ? content.sampleScore : animatedScore} content={content} reducedMotion={reducedMotion} />
          <div className="landing-score-caption">{content.scoreLabel}</div>
        </div>
        <div className="landing-signal-panel">
          <div className="landing-panel-label">{content.statusLabel}</div>
          {content.statusItems.map((item) => <div className="landing-signal-row" key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}
        </div>
      </div>
      <p className="landing-band-note">{content.bandThresholds}</p>
      <div className="landing-ticket-section">
        <div className="landing-panel-label">{content.ticketsLabel}</div>
        <div className="landing-ticket-list">{content.tickets.map((ticket, index) => <TicketChip key={ticket.key} ticket={ticket} content={content} index={index} reducedMotion={reducedMotion} />)}</div>
      </div>
    </>
  );
}

export default function Hero({ content, reducedMotion }) {
  const magneticPrimary = useMagneticHover(!reducedMotion);
  const magneticSecondary = useMagneticHover(!reducedMotion);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const visualX = useSpring(pointerX, { stiffness: 90, damping: 22, mass: 0.7 });
  const visualY = useSpring(pointerY, { stiffness: 90, damping: 22, mass: 0.7 });
  const words = content.headline.split(' ');

  useEffect(() => {
    if (reducedMotion) {
      pointerX.set(0);
      pointerY.set(0);
    }
  }, [pointerX, pointerY, reducedMotion]);

  function movePreview(event) {
    if (reducedMotion || !window.matchMedia('(pointer: fine)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left - bounds.width / 2) * 0.012);
    pointerY.set((event.clientY - bounds.top - bounds.height / 2) * 0.012);
  }

  const headlineVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.045 } } };
  const wordVariants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.48, ease: 'easeOut' } } };
  const reveal = reducedMotion ? {} : { initial: { opacity: 0, y: 10 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } };

  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-hero-grid" aria-hidden="true" />
      <div className="landing-hero-copy">
        <motion.p className="landing-eyebrow" {...reveal} transition={reducedMotion ? { duration: 0 } : { duration: 0.45 }}>{content.eyebrow}</motion.p>
        <motion.h1 id="landing-title" variants={headlineVariants} initial={reducedMotion ? false : 'hidden'} whileInView={reducedMotion ? undefined : 'visible'} viewport={{ once: true }}>
          {words.map((word, index) => <motion.span className="landing-headline-word" variants={wordVariants} key={`${word}-${index}`}>{word}{index < words.length - 1 ? ' ' : ''}</motion.span>)}
        </motion.h1>
        <motion.p className="landing-subline" {...reveal} transition={reducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.2 }}>{content.subline}</motion.p>
        <motion.div className="landing-hero-actions" {...reveal} transition={reducedMotion ? { duration: 0 } : { duration: 0.45, delay: 0.28 }}>
          <Link ref={magneticPrimary} className="landing-button" to="/register">{content.primaryAction}<span aria-hidden="true">↗</span></Link>
          <a ref={magneticSecondary} className="landing-button-secondary" href="#health-score">{content.secondaryAction}<span aria-hidden="true">↓</span></a>
        </motion.div>
      </div>

      <div className="landing-preview-stage" onPointerMove={movePreview} onPointerLeave={() => { pointerX.set(0); pointerY.set(0); }}>
        {reducedMotion ? (
          <article className="landing-dashboard-card" aria-label={content.accessibility.heroVisual}>
            <DashboardPreview content={content} reducedMotion />
          </article>
        ) : (
          <motion.article className="landing-dashboard-card" style={{ x: visualX, y: visualY }} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.12 }} aria-label={content.accessibility.heroVisual}>
            <DashboardPreview content={content} reducedMotion={false} />
          </motion.article>
        )}
      </div>
    </section>
  );
}
