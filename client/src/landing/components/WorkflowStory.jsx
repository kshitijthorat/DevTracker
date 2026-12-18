import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { landingContent } from '../data/content';

gsap.registerPlugin(useGSAP);

function CheckMark({ complete, staticMode = false }) {
  return (
    <svg viewBox="0 0 20 20" className={`landing-story-check ${complete ? 'is-complete' : ''}`} aria-hidden="true">
      <motion.path d="m4 10 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ strokeDashoffset: complete ? 0 : 18 }} transition={{ duration: staticMode ? 0 : 0.28 }} />
    </svg>
  );
}

function BoardVisual({ content, cursor, reducedMotion }) {
  const activeStatus = cursor.buildStage;
  return (
    <div className="landing-story-visual">
      <div className="landing-visual-heading"><span>{content.boardTitle}</span><span className="landing-sample-label">{content.sampleData}</span></div>
      {cursor.step === 0 && <div className="landing-plan-cards">{content.planTasks.map((task, index) => <motion.div className="landing-plan-card" key={task.key} initial={reducedMotion ? false : { opacity: 0, y: 10 }} whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.12, duration: 0.3 }}><code>{task.key}</code><span>{task.label}</span><CheckMark staticMode={reducedMotion} /></motion.div>)}</div>}
      {cursor.step === 1 && (
        <div className="landing-mini-board">
          {content.boardColumns.map((column, index) => <div className="landing-board-column" key={column}>
            <div className="landing-board-column-title"><span>{column}</span><span>{index === activeStatus ? '1' : '0'}</span></div>
            {index === activeStatus && <motion.div className="landing-board-task" layoutId="landing-story-task" transition={{ type: 'spring', stiffness: 320, damping: 30 }}><code>{content.activeTask}</code><span>{content.planTasks[0].label}</span></motion.div>}
          </div>)}
          {!reducedMotion && <span className="landing-board-sr-status" aria-live="polite">{content.boardColumns[activeStatus]}</span>}
        </div>
      )}
      {cursor.step === 2 && <GuardVisual content={content} phase={cursor.guardPhase} reducedMotion={reducedMotion} />}
      {cursor.step === 3 && <ReleaseVisual content={content} readyCount={cursor.releaseCount} reducedMotion={reducedMotion} />}
    </div>
  );
}

function GuardVisual({ content, phase, reducedMotion }) {
  const complete = reducedMotion || phase === 'done';
  const bugComplete = reducedMotion || phase !== 'blocked';
  const criteriaComplete = reducedMotion ? content.criteria.length : phase === 'criteria-two' || phase === 'done' ? 2 : phase === 'criteria-one' ? 1 : 0;
  return (
    <div className="landing-guard-story">
      <div className="landing-guard-before">
        <div className={`landing-guard-task ${phase === 'blocked' && !reducedMotion ? 'landing-guard-shake' : ''}`}>
          <code>{content.activeTask}</code><span>{content.attemptDone}</span><span className="landing-inline-status landing-status-danger">{content.blocked}</span>
        </div>
        <AnimatePresence mode="wait">
          {(reducedMotion || phase !== 'done') && <motion.div className="landing-blocker-callout" key={content.blockedTitle} initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            <strong>{content.blockedTitle}</strong>
            <ul>{content.blockers.map((blocker) => <li key={blocker}>{blocker}</li>)}</ul>
            <p>{content.reviewRule}</p>
          </motion.div>}
        </AnimatePresence>
      </div>
      <div className="landing-guard-resolution">
        <div className={`landing-resolution-row ${bugComplete ? 'is-complete' : ''}`}><CheckMark complete={bugComplete} staticMode={reducedMotion} /><span>{content.bugResolved}</span></div>
        {content.criteria.map((criterion, index) => {
          const checked = index < criteriaComplete;
          return <div className={`landing-resolution-row ${checked ? 'is-complete' : ''}`} key={criterion}><CheckMark complete={checked} staticMode={reducedMotion} /><span>{criterion}</span></div>;
        })}
        {complete && <motion.div className="landing-done-callout" initial={reducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}><CheckMark complete staticMode={reducedMotion} /><strong>{content.doneAllowed}</strong><span>{content.done}</span></motion.div>}
      </div>
    </div>
  );
}

function ReleaseVisual({ content, readyCount, reducedMotion }) {
  const completeCount = reducedMotion ? content.releaseChecks.length : readyCount;
  const isReady = completeCount === content.releaseChecks.length;
  return (
    <div className="landing-release-story">
      <div className="landing-release-checks">
        {content.releaseChecks.map((check, index) => {
          const complete = index < completeCount;
          return <div className={`landing-release-row ${complete ? 'is-complete' : ''}`} key={check.label}><CheckMark complete={complete} staticMode={reducedMotion} /><span>{check.label}</span><strong>{complete ? check.state : content.blocked}</strong></div>;
        })}
      </div>
      <p className="landing-release-note">{content.highBugNote}</p>
      {isReady && <motion.div className="landing-ready-badge" initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 24 }}><CheckMark complete staticMode={reducedMotion} /><span>{content.ready}</span></motion.div>}
    </div>
  );
}

export default function WorkflowStory({ reducedMotion }) {
  const rootRef = useRef(null);
  const introRef = useRef(null);
  const storyRef = useRef(null);
  const stageRef = useRef(null);
  const [pinnedMode, setPinnedMode] = useState(false);
  const [cursor, setCursor] = useState({ step: 0, buildStage: 0, guardPhase: 'blocked', releaseCount: 0 });
  const { problem, story, accessibility } = landingContent;
  const words = problem.sentence.split(' ');

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      setPinnedMode(true);
      const statementWords = gsap.utils.toArray('.landing-problem-word', introRef.current);
      gsap.to(statementWords, {
        opacity: 1,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: introRef.current, start: 'top 72%', end: 'bottom 34%', scrub: true }
      });
      gsap.to({}, {
        scrollTrigger: {
          id: 'devtrack-landing-story-pin',
          trigger: storyRef.current,
          start: 'top top+=72',
          end: () => `+=${window.innerHeight * 3.2}`,
          pin: stageRef.current,
          pinSpacing: false,
          scrub: 0.6,
          onUpdate: ({ progress }) => {
            const step = Math.min(3, Math.floor(progress * 4));
            const localProgress = (progress * 4) - step;
            const buildStage = localProgress < 0.34 ? 0 : localProgress < 0.68 ? 1 : 2;
            const guardPhase = localProgress < 0.22 ? 'blocked' : localProgress < 0.43 ? 'bug-resolved' : localProgress < 0.65 ? 'criteria-one' : localProgress < 0.86 ? 'criteria-two' : 'done';
            const releaseCount = localProgress < 0.25 ? 0 : localProgress < 0.5 ? 1 : localProgress < 0.75 ? 2 : 3;
            setCursor((current) => current.step === step && current.buildStage === buildStage && current.guardPhase === guardPhase && current.releaseCount === releaseCount
              ? current
              : { step, buildStage, guardPhase, releaseCount });
          }
        }
      });
      return () => setPinnedMode(false);
    });
    return () => media.revert();
  }, { scope: rootRef, dependencies: [reducedMotion], revertOnUpdate: true });

  const renderStoryStep = (step, active = false) => (
    <article className={`landing-story-step ${active ? 'is-active' : ''}`} key={step.id} aria-current={active ? 'step' : undefined}>
      <span className="landing-step-number">{String(story.steps.indexOf(step) + 1).padStart(2, '0')}</span>
      <div><p className="landing-step-label">{step.label}</p><h3>{step.title}</h3><p>{step.description}</p></div>
    </article>
  );

  return (
    <div className={`landing-workflow-module landing-reserve-story ${pinnedMode ? 'landing-pinned-mode' : 'landing-static-mode'}`} ref={rootRef}>
      <section className="landing-problem landing-reserve-problem" id={problem.id} ref={introRef} aria-labelledby="landing-problem-title">
        <p className="landing-kicker">{problem.eyebrow}</p>
        <h2 id="landing-problem-title" aria-label={problem.sentence}>{words.map((word, index) => <span className="landing-problem-word" aria-hidden="true" key={`${word}-${index}`}>{word}{index < words.length - 1 ? ' ' : ''}</span>)}</h2>
        <p className="landing-problem-support">{problem.supporting}</p>
      </section>
      <section className={`landing-story-section ${pinnedMode ? 'landing-story-pinned' : 'landing-story-stacked'}`} ref={storyRef} aria-labelledby="landing-story-title">
        <div className="landing-story-stage" ref={stageRef}>
          <div className="landing-story-heading"><p className="landing-kicker">{story.eyebrow}</p><h2 id="landing-story-title">{story.title}</h2></div>
          {pinnedMode ? (
            <div className="landing-story-active-layout">
              <div className="landing-story-copy" aria-live="polite">{renderStoryStep(story.steps[cursor.step], true)}<div className="landing-step-indicator" aria-label={accessibility.story}>{story.steps.map((step, index) => <span className={index === cursor.step ? 'is-active' : ''} key={step.id}>{index + 1}</span>)}</div></div>
              <BoardVisual content={story} cursor={cursor} reducedMotion={false} />
            </div>
          ) : (
            <div className="landing-story-stack">{story.steps.map((step, index) => <div className="landing-story-static-item" key={step.id}>{renderStoryStep(step)}<BoardVisual content={story} cursor={{ step: index, buildStage: 2, guardPhase: 'done', releaseCount: 3 }} reducedMotion={reducedMotion || !pinnedMode} /><div className="landing-story-mobile-indicator" aria-label={accessibility.story}>{index + 1} / {story.steps.length}</div></div>)}</div>
          )}
        </div>
      </section>
    </div>
  );
}
