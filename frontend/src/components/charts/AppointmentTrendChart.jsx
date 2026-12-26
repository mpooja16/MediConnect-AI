import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const AppointmentTrendChart = ({ data }) => (
  <ResponsiveContainer width="100%" height={220}>
    <LineChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickFormatter={(d) => d.slice(5)} />
      <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} allowDecimals={false} />
      <Tooltip
        contentStyle={{ borderRadius: 12, border: '1px solid #F3F4F6', fontSize: 12 }}
        labelFormatter={(d) => `Date: ${d}`}
      />
      <Line type="monotone" dataKey="count" stroke="#0D9488" strokeWidth={2} dot={false} name="Appointments" />
    </LineChart>
  </ResponsiveContainer>
);

export default AppointmentTrendChart;