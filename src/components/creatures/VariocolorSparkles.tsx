const SPARKLES = [
  { left: '16%', top: '24%', delay: '0s' },
  { left: '78%', top: '18%', delay: '0.6s' },
  { left: '84%', top: '62%', delay: '1.2s' },
  { left: '24%', top: '72%', delay: '1.8s' },
  { left: '54%', top: '34%', delay: '0.9s' },
  { left: '42%', top: '82%', delay: '1.5s' },
];

export function VariocolorSparkles() {
  return (
    <div className="variocolor-sparkles" aria-hidden="true">
      {SPARKLES.map((dot, idx) => (
        <span
          key={idx}
          className="sparkle-dot"
          style={{ left: dot.left, top: dot.top, animationDelay: dot.delay }}
        />
      ))}
    </div>
  );
}
