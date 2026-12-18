import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { landingContent } from '../data/content';

function WorkspacePreview({ role }) {
  return (
    <div className="landing-role-preview" aria-label={role.previewTitle}>
      <div className="landing-role-preview-top"><span className="landing-role-avatar" aria-hidden="true">{role.label.slice(0, 1)}</span><div><strong>{role.previewTitle}</strong><span>{landingContent.roles.previewLabel}</span></div><span className="landing-preview-menu" aria-hidden="true">•••</span></div>
      <div className="landing-role-preview-body">
        <div className="landing-role-preview-sidebar" aria-hidden="true"><span /><span /><span /></div>
        <div className="landing-role-preview-items">{role.previewItems.map((item, index) => <div className="landing-role-preview-item" key={item}><span className="landing-role-preview-icon" aria-hidden="true">{index + 1}</span><span>{item}</span><span className="landing-role-preview-line" aria-hidden="true" /></div>)}</div>
      </div>
    </div>
  );
}

export default function RoleExplorer({ reducedMotion }) {
  const { roles, accessibility } = landingContent;
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef([]);
  const activeRole = roles.roles[activeIndex];

  function handleKeyDown(event, index) {
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % roles.roles.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + roles.roles.length) % roles.roles.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = roles.roles.length - 1;
    else return;
    event.preventDefault();
    setActiveIndex(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section className="landing-roles landing-reserve-roles" id={roles.id} aria-labelledby="landing-roles-title">
      <div className="landing-section-heading">
        <p className="landing-kicker">{roles.eyebrow}</p>
        <h2 id="landing-roles-title">{roles.title}</h2>
        <p>{roles.description}</p>
      </div>
      <div className="landing-role-tabs" role="tablist" aria-label={accessibility.roleTabs}>
        {roles.roles.map((role, index) => <button type="button" role="tab" id={`landing-role-tab-${role.id}`} aria-controls={`landing-role-panel-${role.id}`} aria-selected={activeIndex === index} tabIndex={activeIndex === index ? 0 : -1} ref={(element) => { tabRefs.current[index] = element; }} onClick={() => setActiveIndex(index)} onKeyDown={(event) => handleKeyDown(event, index)} key={role.id}>
          {activeIndex === index && <motion.span className="landing-role-tab-indicator" layoutId="landing-role-tab-indicator" transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30 }} />}
          <span>{role.label}</span>
        </button>)}
      </div>
      <div className="landing-role-panel" role="tabpanel" id={`landing-role-panel-${activeRole.id}`} aria-labelledby={`landing-role-tab-${activeRole.id}`} tabIndex="0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div className="landing-role-panel-content" key={activeRole.id} initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}>
            <div className="landing-role-copy"><p className="landing-role-overline">{activeRole.label}</p><h3>{activeRole.title}</h3><ul>{activeRole.bullets.map((bullet) => <li key={bullet}><span aria-hidden="true">✓</span>{bullet}</li>)}</ul></div>
            <WorkspacePreview role={activeRole} />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
