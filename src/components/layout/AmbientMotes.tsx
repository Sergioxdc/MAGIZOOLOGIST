const MOTES = [
  { left: '8%', top: '76%', size: 4, duration: '13s', delay: '0s' },
  { left: '19%', top: '62%', size: 3, duration: '16s', delay: '2.4s' },
  { left: '34%', top: '82%', size: 5, duration: '18s', delay: '1.1s' },
  { left: '49%', top: '70%', size: 3, duration: '14s', delay: '4.2s' },
  { left: '63%', top: '86%', size: 4, duration: '17s', delay: '0.8s' },
  { left: '78%', top: '68%', size: 3, duration: '15s', delay: '3.1s' },
  { left: '89%', top: '80%', size: 5, duration: '19s', delay: '1.7s' },
  { left: '28%', top: '42%', size: 3, duration: '20s', delay: '5s' },
  { left: '71%', top: '38%', size: 3, duration: '16s', delay: '2.8s' },
];

export function AmbientMotes() {
  return (
    <div className="ambient-motes" aria-hidden="true">
      {MOTES.map((mote, index) => (
        <span
          key={index}
          className="ambient-mote"
          style={{
            left: mote.left,
            top: mote.top,
            width: mote.size,
            height: mote.size,
            animationDuration: mote.duration,
            animationDelay: mote.delay,
          }}
        />
      ))}
    </div>
  );
}
