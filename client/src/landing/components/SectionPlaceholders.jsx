export default function SectionPlaceholders({ sections }) {
  return sections.map((section) => <section className="landing-section-placeholder" id={section.id} aria-label={section.label} key={section.id} />);
}
