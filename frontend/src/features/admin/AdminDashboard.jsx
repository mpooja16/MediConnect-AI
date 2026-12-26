import { useEffect, useState } from 'react';
import { Users, UserCheck, Calendar, AlertCircle } from 'lucide-react';
import Card from '../../components/common/Card';
import AppointmentTrendChart from '../../components/charts/AppointmentTrendChart';
import analyticsApi from '../../api/analyticsApi';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, tone = 'primary', alert = false }) => (
  <Card className={`flex items-center gap-4 ${alert ? 'border-amber-300 bg-amber-50' : ''}`}>
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${alert ? 'bg-amber-100' : `bg-${tone}-50`}`}>
      <Icon className={`w-5 h-5 ${alert ? 'text-amber-600' : `text-${tone}-600`}`} />
    </div>
    <div>
      <p className="text-xl font-bold text-neutral-900">{value}</p>
      <p className="text-xs text-neutral-500">{label}</p>
    </div>
  </Card>
);

const AdminDashboard = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    analyticsApi.getHospitalDashboard({}).then(({ data: res }) => setData(res.data));
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900">Hospital Overview</h1>

      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Patients" value={data?.totalCounts?.totalPatients ?? '—'} />
        <StatCard icon={UserCheck} label="Active Doctors" value={data?.totalCounts?.totalDoctors ?? '—'} tone="secondary" />
        <StatCard icon={Calendar} label="Total Appointments" value={data?.totalCounts?.totalAppointments ?? '—'} />
        <Link to="/admin/doctor-verification">
          <StatCard
            icon={AlertCircle}
            label="Pending Verifications"
            value={data?.totalCounts?.pendingVerifications ?? '—'}
            alert={data?.totalCounts?.pendingVerifications > 0}
          />
        </Link>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <p className="font-semibold text-neutral-900 mb-2">Appointment Volume Trend</p>
          {data?.appointmentsTrend ? (
            <AppointmentTrendChart data={data.appointmentsTrend} />
          ) : (
            <div className="h-[220px] bg-neutral-100 rounded-xl animate-pulse" />
          )}
        </Card>

        <Card>
          <p className="font-semibold text-neutral-900 mb-3">Top Rated Doctors</p>
          <div className="space-y-3">
            {data?.topRatedDoctors?.map((doc) => (
              <div key={doc._id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-xs font-semibold">
                    {doc.name?.[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">Dr. {doc.name}</p>
                    <p className="text-xs text-neutral-500">{doc.specialization}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-amber-500 text-sm font-medium">
                  <Star className="w-3.5 h-3.5 fill-current" /> {doc.averageRating?.toFixed(1)}
                </div>
              </div>
            ))}
            {(!data?.topRatedDoctors || data.topRatedDoctors.length === 0) && (
              <p className="text-sm text-neutral-400">No rated doctors yet</p>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <p className="font-semibold text-neutral-900 mb-4">Appointments by Department</p>
        <div className="space-y-2">
          {data?.departmentBreakdown?.map((d) => {
            const maxCount = Math.max(...data.departmentBreakdown.map((x) => x.appointmentCount), 1);
            return (
              <div key={d.department} className="flex items-center gap-3">
                <span className="text-sm text-neutral-700 w-32 shrink-0 truncate">{d.department}</span>
                <div className="flex-1 h-6 bg-neutral-100 rounded-lg overflow-hidden">
                  <div
                    className="h-full bg-primary-500 rounded-lg transition-all"
                    style={{ width: `${(d.appointmentCount / maxCount) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-neutral-900 w-8 text-right">{d.appointmentCount}</span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;