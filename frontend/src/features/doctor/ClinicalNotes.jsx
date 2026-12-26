import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileText, Pill, Plus, Trash2 } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import emrApi from '../../api/emrApi';
import prescriptionApi from '../../api/prescriptionApi';

const ClinicalNotes = () => {
  const { patientId } = useParams();
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get('appointmentId');

  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  // New EMR entry form state
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState([{ condition: '', icdCode: '', notes: '' }]);
  const [isSubmittingEmr, setIsSubmittingEmr] = useState(false);

  // Prescription form state
  const [medications, setMedications] = useState([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
  const [isIssuingRx, setIsIssuingRx] = useState(false);

  useEffect(() => {
    emrApi
      .getPatientHistory(patientId)
      .then(({ data }) => setHistory(data.data.records))
      .catch((err) => {
        // Circle-of-care rejection (Part 7) surfaces here if this doctor has
        // no treatment relationship with this patient — shown honestly, not hidden.
        if (err.response?.data?.errorCode === 'NO_TREATMENT_RELATIONSHIP') {
          toast.error("You don't have a treatment relationship with this patient yet.");
        }
      })
      .finally(() => setIsLoadingHistory(false));
  }, [patientId]);

  const handleCreateEmr = async () => {
    if (!chiefComplaint.trim()) {
      toast.error('Chief complaint is required');
      return;
    }
    setIsSubmittingEmr(true);
    try {
      const { data } = await emrApi.createEntry({
        patient: patientId,
        appointment: appointmentId || null,
        chiefComplaint,
        clinicalNotes,
        diagnosis: diagnosis.filter((d) => d.condition.trim()),
      });
      setHistory([data.data.emr, ...history]);
      setChiefComplaint('');
      setClinicalNotes('');
      setDiagnosis([{ condition: '', icdCode: '', notes: '' }]);
      toast.success('Clinical record saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save record');
    } finally {
      setIsSubmittingEmr(false);
    }
  };

  const handleIssuePrescription = async () => {
    const validMeds = medications.filter((m) => m.name.trim() && m.dosage.trim());
    if (validMeds.length === 0) {
      toast.error('Add at least one complete medication');
      return;
    }
    setIsIssuingRx(true);
    try {
      await prescriptionApi.issue({ patient: patientId, medications: validMeds });
      toast.success('Prescription issued — PDF will be ready shortly');
      setMedications([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to issue prescription');
    } finally {
      setIsIssuingRx(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900">Patient Encounter</h1>

      {/* New clinical record entry */}
      <Card>
        <h2 className="font-semibold text-neutral-900 mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4" /> New Clinical Record
        </h2>
        <div className="space-y-3">
          <Input label="Chief complaint" value={chiefComplaint} onChange={(e) => setChiefComplaint(e.target.value)} />
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Clinical notes</label>
            <textarea
              rows={4}
              className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-neutral-700">Diagnosis</label>
              <button
                type="button"
                onClick={() => setDiagnosis([...diagnosis, { condition: '', icdCode: '', notes: '' }])}
                className="text-xs text-primary-600 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {diagnosis.map((d, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 mb-2">
                <Input
                  placeholder="Condition"
                  value={d.condition}
                  onChange={(e) => {
                    const updated = [...diagnosis];
                    updated[i].condition = e.target.value;
                    setDiagnosis(updated);
                  }}
                />
                <Input
                  placeholder="ICD-10 code"
                  value={d.icdCode}
                  onChange={(e) => {
                    const updated = [...diagnosis];
                    updated[i].icdCode = e.target.value;
                    setDiagnosis(updated);
                  }}
                />
                <Input
                  placeholder="Notes"
                  value={d.notes}
                  onChange={(e) => {
                    const updated = [...diagnosis];
                    updated[i].notes = e.target.value;
                    setDiagnosis(updated);
                  }}
                />
              </div>
            ))}
          </div>

          <Button onClick={handleCreateEmr} isLoading={isSubmittingEmr}>Save Clinical Record</Button>
        </div>
      </Card>

      {/* Issue prescription */}
      <Card>
        <h2 className="font-semibold text-neutral-900 mb-4 flex items-center gap-2">
          <Pill className="w-4 h-4" /> Issue Prescription
        </h2>
        {medications.map((med, i) => (
          <div key={i} className="grid grid-cols-5 gap-2 mb-2 items-end">
            <Input placeholder="Medication" value={med.name} onChange={(e) => {
              const updated = [...medications]; updated[i].name = e.target.value; setMedications(updated);
            }} />
            <Input placeholder="Dosage" value={med.dosage} onChange={(e) => {
              const updated = [...medications]; updated[i].dosage = e.target.value; setMedications(updated);
            }} />
            <Input placeholder="Frequency" value={med.frequency} onChange={(e) => {
              const updated = [...medications]; updated[i].frequency = e.target.value; setMedications(updated);
            }} />
            <Input placeholder="Duration" value={med.duration} onChange={(e) => {
              const updated = [...medications]; updated[i].duration = e.target.value; setMedications(updated);
            }} />
            <button
              onClick={() => setMedications(medications.filter((_, idx) => idx !== i))}
              className="p-2 text-neutral-400 hover:text-danger"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <button
          onClick={() => setMedications([...medications, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }])}
          className="text-xs text-primary-600 hover:underline flex items-center gap-1 mb-4"
        >
          <Plus className="w-3.5 h-3.5" /> Add medication
        </button>
        <Button onClick={handleIssuePrescription} isLoading={isIssuingRx} variant="secondary">
          Issue Prescription
        </Button>
      </Card>

      {/* Visit history */}
      <Card>
        <h2 className="font-semibold text-neutral-900 mb-4">Previous Visits</h2>
        {isLoadingHistory ? (
          <div className="h-20 bg-neutral-100 rounded-xl animate-pulse" />
        ) : history.length === 0 ? (
          <p className="text-sm text-neutral-500 text-center py-8">No previous records for this patient.</p>
        ) : (
          <div className="space-y-3">
            {history.map((r) => (
              <div key={r._id} className="border-b border-neutral-100 pb-3 last:border-0">
                <p className="text-sm font-medium text-neutral-900">{r.chiefComplaint}</p>
                <p className="text-xs text-neutral-500">{new Date(r.visitDate).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default ClinicalNotes;