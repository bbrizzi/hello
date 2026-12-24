function ridge(
  seed: number,
  base: number,
  amplitude: number,
  color: string,
  trees = false,
) {
  let n = seed;
  function rand() {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  }
  function y(x: number) {
    return (
      base +
      amplitude *
        (0.48 * Math.sin(x / 69 + seed) +
          0.26 * Math.sin(x / 36) +
          0.12 * Math.sin(x / 17 + seed) +
          0.06 * Math.sin(x / 6)) -
      (x > 540 ? (x - 540) * 0.23 : 0)
    );
  }
  let path = "M0 180";
  for (let i = 0; i <= 720; i += 2)
    path += "L" + i + " " + (y(i) + rand() * 2).toFixed(1);
  return (
    <g fill={color}>
      <path d={path + "V180Z"} />
      {trees &&
        Array.from({ length: 210 }, (_, i) => {
          const x = 720 * rand(),
            h = (rand() ** 3 * 26 + 4) * (x > 590 ? 1.65 : 1);
          return (
            <use
              key={i}
              href="#pine"
              transform={
                "translate(" + x + " " + (y(x) + 5) + ") scale(" + h / 40 + ")"
              }
            />
          );
        })}
    </g>
  );
}
export function Landscape() {
  return (
    <svg className="landscape" viewBox="0 0 720 180" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#deddfb" />
          <stop offset=".68" stopColor="#ffeadf" />
        </linearGradient>
        <path
          id="pine"
          d="M0 -40L-5 -24L-2 -26L-8 -15L-4 -17L-10 -6L-5 -9L-12 0H12L5 -9L10 -6L4 -17L8 -15L2 -26L5 -24Z"
        />
      </defs>
      <path d="M0 0H720V180H0Z" fill="url(#sky)" />
      <circle cx="447" cy="82" r="37" fill="#ffbc83" />
      {ridge(7, 106, 38, "#d4c6e7")}
      {ridge(18, 122, 28, "#b8aedf")}
      {ridge(3, 139, 27, "#9794d0", true)}
      {ridge(5, 166, 22, "#726fba", true)}
      {ridge(10, 191, 26, "#504e94", true)}
      <path
        stroke="#706792"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        d="M320 58q6 -1 9 4q2 -6 8 -7 M350 39q4 0 7 3q2 -4 6 -5 M363 64q4 -1 6 2q2 -4 6 -5"
      />
    </svg>
  );
}
