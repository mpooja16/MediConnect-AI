import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FileText, Pill, Clock, ArrowRight } from 'lucide-react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import appointmentApi from '../../api/appointmentApi';
import useAuthStore from '../../store/authStore';
import { format } from 'date-fns';

const PatientDashboard = () => {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState(null); // null = loading, [] = loaded-but-empty
  const [error, setError] = useState(null);

  useEffect(() => {
    appointmentApi
      .getMyAppointments({ limit: 5 })
      .then(({ data }) => setAppointments(data.data.appointments))
      .catch(() => setError('Unable to load your appointments right now.'));
  }, []);

  const upcoming = appointments?.filter((a) => ['pending', 'confirmed'].includes(a.status)) || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Welcome back, {user?.name?.split(' ')[0]}</h1>
        <p className="text-neutral-500 mt-1">Here's what's happening with your care</p>
      </div>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Link to="/patient/book-appointment">
          <Card hoverable className="flex items-center gap-4 cursor-pointer">
            <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="font-medium text-neutral-900">Book Appointment</p>
              <p className="text-xs text-neutral-500">Find and schedule a doctor</p>
            </div>
          </Card>
        </Link>
        <Link to="/patient/medical-records">
          <Card hoverable className="flex items-center gap-4 cursor-pointer">
            <div className="w-11 h-11 rounded-xl bg-secondary-500/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-secondary-600" />
            </div>
            <div>
              <p className="font-medium text-neutral-900">Medical Records</p>
              <p className="text-xs text-neutral-500">View history & prescriptions</p>
            </div>
          </Card>
        </Link>
        <Card hoverable className="flex items-center gap-4 cursor-pointer">
          <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center">
            <Pill className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="font-medium text-neutral-900">Medicine Reminders</p>
            <p className="text-xs text-neutral-500">Manage your schedule</p>
          </div>
        </Card>
      </div>

      {/* Upcoming appointments */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-neutral-900">Upcoming Appointments</h2>
          <Link to="/patient/medical-records" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {appointments === null ? (
          <SkeletonList />
        ) : error ? (
          <p className="text-sm text-danger">{error}</p>
        ) : upcoming.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming appointments"
            description="Book your next visit with one of our verified doctors."
            action={
              <Link to="/patient/book-appointment">
                <Button size="sm">Book Now</Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {upcoming.map((appt) => (
              <div key={appt._id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
                    {appt.doctor?.name?.[0]}
                  </div>
                  <div>
                    <p className="font-medium text-neutral-900 text-sm">Dr. {appt.doctor?.name}</p>
                    <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      {format(new Date(appt.appointmentDate), 'MMM d, yyyy')} at {appt.startTime}
                    </p>
                  </div>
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

const SkeletonList = () => (
  <div className="space-y-3">
    {[1, 2, 3].map((i) => (
      <div key={i} className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
    ))}
  </div>
);

const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="text-center py-10">
    <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto mb-3">
      <Icon className="w-5 h-5 text-neutral-400" />
    </div>
    <p className="font-medium text-neutral-900">{title}</p>
    <p className="text-sm text-neutral-500 mt-1 mb-4">{description}</p>
    {action}
  </div>
);

export default PatientDashboard;