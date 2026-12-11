import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMediaQuery } from '@/hooks/useMediaQuery';

/** Single series: one hue, no legend, thin rounded bars anchored to the baseline, hover tooltip, table view for AT. */
export function MinutesChart({
  data,
  unit = 'min',
}: {
  data: { label: string; minutes: number }[];
  unit?: string;
}) {
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <div>
      <div className="h-[200px] w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="#EEF1F6" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: '#E1E7F2' }}
              tick={{ fill: '#53627F', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#53627F', fontSize: 12 }}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: '#F4F7FB' }}
              formatter={(v) => [`${v} ${unit}`, 'Time learning']}
              contentStyle={{ borderRadius: 10, border: '1px solid #E1E7F2', fontSize: 13, color: '#0D1B3E' }}
              labelStyle={{ fontWeight: 600 }}
            />
            <Bar
              dataKey="minutes"
              fill="#1650D8"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive={!reduce}
              animationDuration={600}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Minutes of learning</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Minutes</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{d.minutes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
