/** The picture a page opens with. `art` is one of the drawings from scenes.js, so every page shares the same garden. */
export function SceneBand({ art }) {
  return <div className="theme-light pp-scene" dangerouslySetInnerHTML={{ __html: art }} />;
}

export default function TabHeader({ art, title, intro, children, className = '' }) {
  return (
    <section className={`panel overflow-hidden max-w-xl mx-auto ${className}`}>
      <SceneBand art={art} />
      <div className="p-6 sm:p-8">
        <h1 className="text-[28px] sm:text-[34px] leading-[1.08] mb-2">{title}</h1>
        {intro && <p className="text-[16px] leading-relaxed text-ink/80 mb-6">{intro}</p>}
        {children}
      </div>
    </section>
  );
}
