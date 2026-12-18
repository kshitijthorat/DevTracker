import { landingContent } from '../data/content';

export default function TechStrip() {
  const { techStack, accessibility } = landingContent;
  return (
    <section className="landing-tech landing-reserve-tech" aria-label={accessibility.techStrip}>
      <p>{techStack.label}</p>
      <div className="landing-marquee" aria-hidden="true">
        <div className="landing-marquee-track">
          {[0, 1].map((copy) => <div className="landing-tech-list" key={copy}>{techStack.items.map((item) => <span className="landing-tech-pill" key={`${copy}-${item}`}>{item}</span>)}</div>)}
        </div>
      </div>
      <ul className="landing-tech-list landing-tech-static" aria-label={accessibility.techStrip}>
        {techStack.items.map((item) => <li className="landing-tech-pill" key={item}>{item}</li>)}
      </ul>
    </section>
  );
}
