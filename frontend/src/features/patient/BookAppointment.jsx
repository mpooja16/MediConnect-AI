import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Calendar as CalendarIcon, Star, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import departmentApi from '../../api/departmentApi';
import doctorApi from '../../api/doctorApi';
import appointmentApi from '../../api/appointmentApi';
import aiApi from '../../api/aiApi';

const STEPS = ['Department', 'Doctor', 'Date & Reason', 'Confirm'];

const BookAppointment = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [reasonForVisit, setReasonForVisit] = useState('');

  const [availableSlots, setAvailableSlots] = useState([]);
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    departmentApi.list().then(({ data }) => setDepartments(data.data.departments));
  }, []);

  const handleSelectDepartment = async (dept) => {
    setSelectedDepartment(dept);
    const { data } = await doctorApi.search({ department: dept._id });
    setDoctors(data.data.doctors);
    setStep(1);
  };

  const handleSelectDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setStep(2);
  };

  // Fetch real available slots AND ask the AI for a recommendation among them —
  // note both calls happen, but the AI call's failure never blocks slot selection
  // itself (Part 9's fallback philosophy, mirrored here on the frontend).
  const handleDateAndReasonSubmit = async () => {
    setIsLoadingSlots(true);
    setAiRecommendation(null);
    setSelectedSlot(null);
    try {
      const { data: slotsRes } = await appointmentApi.getAvailableSlots(selectedDoctor._id, selectedDate);
      setAvailableSlots(slotsRes.data.slots);

      if (slotsRes.data.slots.length > 0) {
        try {
          const { data: recRes } = await aiApi.getSlotRecommendation(
            selectedDoctor._id,
            selectedDate,
            reasonForVisit
          );
          setAiRecommendation(recRes.data);
          if (recRes.data.recommendedSlot) {
            setSelectedSlot(recRes.data.recommendedSlot);
          }
        } catch {
          // AI recommendation failing silently is fine — patient can still pick manually
        }
      }
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load available slots');
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleConfirmBooking = async () => {
    setIsBooking(true);
    try {
      await appointmentApi.book({
        doctorId: selectedDoctor._id,
        departmentId: selectedDepartment._id,
        appointmentDate: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        reasonForVisit,
      });
      toast.success('Appointment booked successfully!');
      navigate('/patient/dashboard');
    } catch (err) {
      const message = err.response?.data?.message || 'Booking failed';
      toast.error(message);
      // If the slot was taken by someone else in the meantime (Part 6's race
      // condition safety net firing for real), refresh the slot list rather
      // than leaving the patient stuck retrying a dead slot.
      if (err.response?.data?.errorCode === 'SLOT_UNAVAILABLE') {
        handleDateAndReasonSubmit();
      }
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900 mb-2">Book an Appointment</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2 flex-1">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                i <= step ? 'bg-primary-600 text-white' : 'bg-neutral-100 text-neutral-400'
              }`}
            >
              {i < step ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
            </div>
            <span className={`text-xs font-medium ${i <= step ? 'text-neutral-900' : 'text-neutral-400'}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-neutral-200" />}
          </div>
        ))}
      </div>

      {/* Step 0: Department */}
      {step === 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          {departments.map((dept) => (
            <Card key={dept._id} hoverable className="cursor-pointer" onClick={() => handleSelectDepartment(dept)}>
              <p className="font-medium text-neutral-900">{dept.name}</p>
              <p className="text-sm text-neutral-500 mt-1">{dept.doctorCount} doctor(s) available</p>
            </Card>
          ))}
        </div>
      )}

      {/* Step 1: Doctor */}
      {step === 1 && (
        <div className="space-y-3">
          {doctors.map((doc) => (
            <Card key={doc._id} hoverable className="cursor-pointer flex items-center justify-between" onClick={() => handleSelectDoctor(doc)}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold">
                  {doc.name?.[0]}
                </div>
                <div>
                  <p className="font-medium text-neutral-900">Dr. {doc.name}</p>
                  <p className="text-sm text-neutral-500">{doc.specialization} · ₹{doc.consultationFee}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-amber-500 text-sm font-medium">
                <Star className="w-4 h-4 fill-current" />
                {doc.averageRating?.toFixed(1) || 'New'}
              </div>
            </Card>
          ))}
          {doctors.length === 0 && (
            <p className="text-sm text-neutral-500 text-center py-8">No verified doctors in this department yet.</p>
          )}
        </div>
      )}

      {/* Step 2: Date & Reason */}
      {step === 2 && (
        <Card className="space-y-4">
          <Input
            label="Preferred date"
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Reason for visit</label>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              placeholder="Briefly describe your symptoms or reason for the visit..."
              value={reasonForVisit}
              onChange={(e) => setReasonForVisit(e.target.value)}
            />
            <p className="text-xs text-neutral-400 mt-1">
              This helps our AI assistant suggest the most suitable time slot.
            </p>
          </div>
          <Button
            fullWidth
            disabled={!selectedDate || reasonForVisit.trim().length < 5}
            isLoading={isLoadingSlots}
            onClick={handleDateAndReasonSubmit}
          >
            Find Available Slots
          </Button>
        </Card>
      )}

      {/* Step 3: Slot selection + AI recommendation + confirm */}
      {step === 3 && (
        <div className="space-y-4">
          {aiRecommendation?.isAiGenerated && (
            <Card className="bg-primary-50 border-primary-100 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-primary-900">AI Recommendation</p>
                <p className="text-sm text-primary-700 mt-0.5">{aiRecommendation.reasoning}</p>
                <p className="text-xs text-primary-500 mt-1">
                  Confidence: {Math.round(aiRecommendation.confidenceScore * 100)}%
                </p>
              </div>
            </Card>
          )}

          <Card>
            <p className="font-medium text-neutral-900 mb-4 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Available times for {selectedDate}
            </p>
            {availableSlots.length === 0 ? (
              <p className="text-sm text-neutral-500 text-center py-6">
                No available slots on this date. Please go back and choose a different date.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {availableSlots.map((slot) => {
                  const isRecommended = aiRecommendation?.recommendedSlot?.startTime === slot.startTime;
                  const isSelected = selectedSlot?.startTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      onClick={() => setSelectedSlot(slot)}
                      className={`relative px-3 py-2.5 rounded-xl text-sm font-medium border-2 transition-colors ${
                        isSelected
                          ? 'border-primary-600 bg-primary-600 text-white'
                          : 'border-neutral-200 hover:border-primary-300 text-neutral-700'
                      }`}
                    >
                      {slot.startTime}
                      {isRecommended && !isSelected && (
                        <Sparkles className="w-3 h-3 text-primary-500 absolute -top-1.5 -right-1.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Button fullWidth disabled={!selectedSlot} isLoading={isBooking} onClick={handleConfirmBooking}>
            Confirm Appointment {selectedSlot && `at ${selectedSlot.startTime}`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default BookAppointment;