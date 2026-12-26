import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import appointmentApi from '../../api/appointmentApi';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const PatientList = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    appointmentApi
      .getMyAppointments({ status: statusFilter || undefined, limit: 50 })
      .then(({ data }) => setAppointments(data.data.appointments));
  }, [statusFilter]);

  const filtered = appointments.filter((a) =>
    a.patient?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900">My Patients</h1>

      <div className="flex gap-3">
        <Input
          icon={Search}
          placeholder="Search by patient name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm"
        >
          <option value="">All statuses</option>
          {['pending', 'confirmed', 'completed', 'cancelled', 'no_show'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-3">
        {filtered.map((appt) => (
          <Card
            key={appt._id}
            hoverable
            className="cursor-pointer flex items-center justify-between"
            onClick={() => navigate(`/doctor/patients/${appt.patient._id}?appointmentId=${appt._id}`)}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary-500/10 flex items-center justify-center text-secondary-600 font-semibold text-sm">
                {appt.patient?.name?.[0]}
              </div>
              <div>
                <p className="font-medium text-neutral-900 text-sm">{appt.patient?.name}</p>
                <p className="text-xs text-neutral-500">
                  {format(new Date(appt.appointmentDate), 'MMM d, yyyy')} at {appt.startTime}
                </p>
              </div>
            </div>
            <Badge status={appt.status} />
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-sm text-neutral-500 text-center py-12">No patients found.</p>}
      </div>
    </div>
  );
};

export default PatientList;