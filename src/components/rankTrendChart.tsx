export type RankTrendPoint = {
  date: string;
  bgg_rank?: number | null;
  bgg_average_rating?: number | null;
};

type SparklineProps = {
  values: (number | null | undefined)[];
  /** Lower values are better (rank): draw them towards the top. */
  inverted?: boolean;
  color: string;
  width?: number;
  height?: number;
};

function sparklinePath(
  values: (number | null | undefined)[],
  width: number,
  height: number,
  inverted: boolean,
): string {
  const present = values.filter(
    (value) => value !== null && value !== undefined,
  ) as number[];
  if (present.length < 2) return "";

  const min = Math.min(...present);
  const max = Math.max(...present);
  const span = max - min || 1;
  const stepX = width / (values.length - 1);

  const points: string[] = [];
  values.forEach((value, index) => {
    if (value === null || value === undefined) return;
    const fraction = (value - min) / span;
    const y = inverted ? fraction * height : height - fraction * height;
    points.push(`${(index * stepX).toFixed(1)},${y.toFixed(1)}`);
  });

  return "M" + points.join(" L");
}

function Sparkline({
  values,
  inverted = false,
  color,
  width = 120,
  height = 32,
}: SparklineProps) {
  const path = sparklinePath(values, width, height, inverted);
  if (!path) return <span className="text-sm opacity-50">No data</span>;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      preserveAspectRatio="none"
    >
      <path d={path} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

/**
 * Rank/rating history of a boardgame, as provided by the `rank_trend`
 * field of the detail endpoint (the last 30 BGG snapshots, oldest first).
 */
function RankTrendChart({ trend }: { trend: RankTrendPoint[] }) {
  if (!trend || trend.length < 2) return null;

  const ranks = trend.map((point) => point.bgg_rank);
  const ratings = trend.map((point) => point.bgg_average_rating);
  const latest = trend[trend.length - 1];

  return (
    <div className="container bg-base-200 p-4 mb-2 rounded-md">
      <h2 className="text-lg font-bold mb-2">Rank &amp; rating history</h2>
      <div className="flex flex-wrap gap-8">
        <div>
          <div className="text-sm opacity-70">BGG rank</div>
          <div className="text-xl font-bold">
            {latest.bgg_rank ? `#${latest.bgg_rank}` : "—"}
          </div>
          <Sparkline values={ranks} inverted color="oklch(75.55% 0.131 220.36)" />
        </div>
        <div>
          <div className="text-sm opacity-70">Average rating</div>
          <div className="text-xl font-bold">
            {latest.bgg_average_rating
              ? latest.bgg_average_rating.toFixed(2)
              : "—"}
          </div>
          <Sparkline
            values={ratings}
            color="oklch(79.61% 0.147 129.9)"
          />
        </div>
        <div className="text-sm self-end opacity-70">
          {trend[0].date} – {latest.date}
        </div>
      </div>
    </div>
  );
}

export default RankTrendChart;
