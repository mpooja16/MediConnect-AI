import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  in_progress: '#6366F1',
  completed: '#10B981',
  cancelled: '#9CA3AF',
  no_show: '#EF4444',
};

const StatusDonutChart = ({ data }) => {
  const chartData = data.filter((d) => d.count > 0); // don't render zero-value slices at all

  if (chartData.length === 0) {
    return <p className="text-sm text-neutral-400 text-center py-12">No appointment data yet</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={chartData} dataKey="count" nameKey="status" innerRadius={55} outerRadius={80} paddingAngle={2}>
          {chartData.map((entry) => (
            <Cell key={entry.status} fill={COLORS[entry.status] || '#9CA3AF'} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => value.replace('_', ' ')} />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default StatusDonutChart;