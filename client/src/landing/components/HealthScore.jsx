import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { landingContent } from '../data/content';

const BAND_COLORS = { healthy: '#34D399', moderate: '#FBBF24', risk: '#FB7185' };
const RADIUS = 62;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function getBand(score) {
  if (score >= 80) return { key: 'healthy', label: landingContent.health.healthy, color: BAND_COLORS.healthy };
  if (score >= 60) return { key: 'moderate', label: landingContent.health.moderateRisk, color: BAND_COLORS.moderate };
  return { key: 'risk', label: landingContent.health.atRisk, color: BAND_COLORS.risk };
}

export default function HealthScore({ reducedMotion }) {
  const { health } = landingContent;
  const [values, setValues] = useState(health.presets[0].values);
  const [activePreset, setActivePreset] = useState(health.presets[0].id);
  const score = useMemo(() => Math.round(health.formula.reduce((sum, item) => sum + values[item.key] * item.weight, 0)), [health.formula, values]);
  const band = getBand(score);
  const dashOffset = CIRCUMFERENCE * (1 - score / 100);

  function updateValue(key, nextValue) {
    setActivePreset(null);
    setValues((current) => ({ ...current, [key]: Number(nextValue) }));
  }

  function selectPreset(preset) {
    setValues(preset.values);
    setActivePreset(preset.id);
  }

  return (
    <section className="landing-health landing-reserve-health" id={health.id} aria-labelledby="landing-health-title">
      <div className="landing-section-heading">
        <p className="landing-kicker">{health.eyebrow}</p>
        <h2 id="landing-health-title">{health.title}</h2>
        <p>{health.description}</p>
      </div>
      <div className="landing-health-card">
        <div className="landing-health-controls">
          <span className="landing-sample-label">{health.sampleData}</span>
          <div className="landing-health-formula" aria-label={`${health.formulaLead} ${health.formula.map((item) => `${item.weight.toFixed(2)}${item.key}`).join(' + ')}`}>
            <span>{health.formulaLead}</span>
            {health.formula.map((item, index) => <span key={item.key}>{index > 0 ? ' + ' : ' '}{item.weight.toFixed(2)}{item.key}</span>)}
          </div>
          <div className="landing-score-sliders">
            {health.formula.map((item) => (
              <label className="landing-score-slider" key={item.key}>
                <span className="landing-score-slider-label"><strong>{item.key}</strong><span>{item.label}</span><b>{item.displayWeight}</b></span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={values[item.key]}
                  aria-label={health.accessibleRange.replace('{label}', item.label).replace('{value}', values[item.key])}
                  aria-valuetext={health.sliderValueText.replace('{value}', values[item.key]).replace('{weight}', item.displayWeight)}
                  onChange={(event) => updateValue(item.key, event.target.value)}
                />
                <span className="landing-slider-value" aria-hidden="true">{values[item.key]} / 100</span>
              </label>
            ))}
          </div>
          <div className="landing-preset-area">
            <p>{health.presetsLabel}</p>
            <div className="landing-preset-buttons">
              {health.presets.map((preset) => <button type="button" key={preset.id} className="landing-preset-button" aria-pressed={activePreset === preset.id} onClick={() => selectPreset(preset)}>{preset.label}</button>)}
            </div>
          </div>
        </div>
        <div className="landing-score-result">
          <div className="landing-interactive-gauge">
            <svg viewBox="0 0 148 148" role="img" aria-label={`${health.scoreLabel}: ${score}, ${band.label}`}>
              <circle className="landing-interactive-track" cx="74" cy="74" r={RADIUS} />
              <motion.circle className="landing-interactive-value" cx="74" cy="74" r={RADIUS} stroke={band.color} strokeDasharray={CIRCUMFERENCE} animate={{ strokeDashoffset: dashOffset, stroke: band.color }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 130, damping: 24 }} />
            </svg>
          <div className="landing-interactive-score"><strong>{score}</strong><span>{health.scoreSuffix}</span></div>
          </div>
          <p className="landing-score-result-label">{health.scoreLabel}</p>
          <motion.p className={`landing-health-band landing-health-band-${band.key}`} key={band.key} initial={reducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 24 }}>{band.label}</motion.p>
          <p className="landing-health-note">{health.note}</p>
        </div>
      </div>
    </section>
  );
}
