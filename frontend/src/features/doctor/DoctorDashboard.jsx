import { useEffect, useState } from 'react';
import { Star, TrendingUp, AlertTriangle, Users } from 'lucide-react';
import Card from '../../components/common/Card';
import AppointmentTrendChart from '../../components/charts/AppointmentTrendChart';
import StatusDonutChart from '../../components/charts/StatusDonutChart';
import analyticsApi from '../../api/analyticsApi';
import appointmentApi from '../../api/appointmentApi';
import useAuthStore from '../../store/authStore';
import Badge from '../../components/common/Badge';
import { format } from 'date-fns';

const StatCard = ({ icon: Icon, label, value, tone = 'primary' }) => (
  <Card className="flex items-center gap-4">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center bg-${tone}-50`}>
      <Icon className={`w-5 h-5 text-${tone}-600`} />
    </div>
    <div>
      <p className="text-xl font-bold text-neutral-900">{value}</p>
      <p className="text-xs text-neutral-500">{label}</p>
    </div>
  </Card>
);

const DoctorDashboard = () => {
  const { user } = useAuthStore();
  const [analytics, setAnalytics] = useState(null);
  const [todayAppointments, setTodayAppointments] = useState([]);

  useEffect(() => {
    analyticsApi.getDoctorDashboard({}).then(({ data }) => setAnalytics(data.data));
    appointmentApi
      .getMyAppointments({ date: new Date().toISOString().split('T')[0] })
      .then(({ data }) => setTodayAppointments(data.data.appointments))
      .catch(() => {});
  }, []);

  if (!user?.isVerified) {
    return (
      <Card className="max-w-xl mx-auto mt-12 text-center bg-amber-50 border-amber-200">
        <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
        <h2 className="font-semibold text-neutral-900 mb-1">Verification Pending</h2>
        <p className="text-sm text-neutral-600">
          Your account is awaiting admin verification. You'll be able to accept appointments and appear in
          patient searches once your medical credentials are confirmed.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Good day, Dr. {user?.name?.split(' ')[0]}</h1>
        <p className="text-neutral-500 mt-1">Here's your practice overview</p>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard icon={Star} label="Average Rating" value={analytics?.averageRating?.toFixed(1) || '—'} tone="amber" />
        <StatCard icon={Users} label="Total Reviews" value={analytics?.totalReviews ?? '—'} tone="secondary" />
        <StatCard icon={TrendingUp} label="No-Show Rate" value={`${analytics?.noShowRate ?? 0}%`} tone="primary" />
        <StatCard icon={Users} label="Today's Appointments" value={todayAppointments.length} tone="primary" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <p className="font-semibold text-neutral-900 mb-2">Appointment Trend</p>
          {analytics?.trend ? <AppointmentTrendChart data={analytics.trend} /> : <ChartSkeleton />}
        </Card>
        <Card>
          <p className="font-semibold text-neutral-900 mb-2">Status Breakdown</p>
          {analytics?.statusBreakdown ? <StatusDonutChart data={analytics.statusBreakdown} /> : <ChartSkeleton />}
        </Card>
      </div>

      <Card>
        <p className="font-semibold text-neutral-900 mb-4">Today's Schedule</p>
        {todayAppointments.length === 0 ? (
          <p className="text-sm text-neutral-500 text-center py-8">No appointments scheduled for today.</p>
        ) : (
          <div className="divide-y divide-neutral-100">
            {todayAppointments.map((appt) => (
              <div key={appt._id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-neutral-500 w-14">{appt.startTime}</span>
                  <span className="text-sm font-medium text-neutral-900">{appt.patient?.name}</span>
                </div>
                <Badge status={appt.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

const ChartSkeleton = () => <div className="h-[220px] bg-neutral-100 rounded-xl animate-pulse" />;

export default DoctorDashboard;