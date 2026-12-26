import { useEffect, useState } from 'react';
import { FileText, Pill, Download, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import emrApi from '../../api/emrApi';
import appointmentApi from '../../api/appointmentApi';

const TABS = [
  { key: 'history', label: 'Visit History', icon: FileText },
  { key: 'prescriptions', label: 'Prescriptions', icon: Pill },
  { key: 'appointments', label: 'All Appointments', icon: Calendar },
];

const MedicalRecords = () => {
  const [activeTab, setActiveTab] = useState('history');
  const [records, setRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const loaders = {
      history: () => emrApi.getMyHistory().then(({ data }) => setRecords(data.data.records)),
      prescriptions: () => emrApi.getPrescriptions().then(({ data }) => setPrescriptions(data.data.prescriptions)),
      appointments: () => appointmentApi.getMyAppointments().then(({ data }) => setAppointments(data.data.appointments)),
    };
    loaders[activeTab]().finally(() => setIsLoading(false));
  }, [activeTab]);

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900 mb-6">Medical Records</h1>

      <div className="flex gap-1 mb-6 border-b border-neutral-200">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === key
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-neutral-100 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <>
          {activeTab === 'history' && (
            <div className="space-y-4">
              {records.length === 0 && <p className="text-sm text-neutral-500 text-center py-12">No visit records yet.</p>}
              {records.map((record) => (
                <Card key={record._id}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-medium text-neutral-900">Dr. {record.doctor?.name}</p>
                      <p className="text-xs text-neutral-500">{record.doctor?.specialization}</p>
                    </div>
                    <p className="text-xs text-neutral-400">{format(new Date(record.visitDate), 'MMM d, yyyy')}</p>
                  </div>
                  <p className="text-sm text-neutral-700 mb-2">
                    <span className="font-medium">Chief complaint:</span> {record.chiefComplaint}
                  </p>
                  {record.diagnosis?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {record.diagnosis.map((d, i) => (
                        <span key={i} className="text-xs bg-neutral-100 text-neutral-700 px-2 py-1 rounded-lg">
                          {d.condition}
                        </span>
                      ))}
                    </div>
                  )}
                  {record.labReports?.length > 0 && (
                    <div className="border-t border-neutral-100 pt-2 mt-2 space-y-2">
                      {record.labReports.map((report, i) => (
                        <div key={i} className="text-xs">
                          <p className="font-medium text-neutral-700">{report.testName}</p>
                          {report.aiSummary && (
                            <p className="text-neutral-500 mt-0.5 bg-neutral-50 rounded-lg p-2">
                              🤖 {report.aiSummary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'prescriptions' && (
            <div className="space-y-4">
              {prescriptions.length === 0 && <p className="text-sm text-neutral-500 text-center py-12">No prescriptions yet.</p>}
              {prescriptions.map((rx) => (
                <Card key={rx._id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-neutral-900">Dr. {rx.doctor?.name}</p>
                    <p className="text-xs text-neutral-500 mb-2">
                      Issued {format(new Date(rx.issuedDate), 'MMM d, yyyy')} · <Badge status={rx.status} />
                    </p>
                    <ul className="text-sm text-neutral-700 space-y-0.5">
                      {rx.medications.map((med, i) => (
                        <li key={i}>
                          {med.name} — {med.dosage}, {med.frequency}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {rx.pdfUrl && (
                    <a href={rx.pdfUrl} target="_blank" rel="noopener noreferrer">
                      <button className="p-2 rounded-lg hover:bg-neutral-100">
                        <Download className="w-4 h-4 text-neutral-500" />
                      </button>
                    </a>
                  )}
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="space-y-3">
              {appointments.map((appt) => (
                <Card key={appt._id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-neutral-900 text-sm">Dr. {appt.doctor?.name}</p>
                    <p className="text-xs text-neutral-500">
                      {format(new Date(appt.appointmentDate), 'MMM d, yyyy')} at {appt.startTime}
                    </p>
                  </div>
                  <Badge status={appt.status} />
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MedicalRecords;