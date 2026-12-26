import { useState, useEffect } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import axiosInstance from '../../api/axiosInstance';
import useAuthStore from '../../store/authStore';

const DAYS = [
  { key: 'mon', label: 'Monday' }, { key: 'tue', label: 'Tuesday' }, { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' }, { key: 'fri', label: 'Friday' }, { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

const ScheduleManager = () => {
  const { user } = useAuthStore();
  const [workingHours, setWorkingHours] = useState(user?.workingHours || []);
  const [blockedDates, setBlockedDates] = useState(user?.blockedDates || []);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [newBlockedReason, setNewBlockedReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const getSlotsForDay = (day) => workingHours.filter((wh) => wh.day === day);

  const addSlot = (day) => {
    setWorkingHours([...workingHours, { day, startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30 }]);
  };

  const updateSlot = (day, index, field, value) => {
    const daySlots = getSlotsForDay(day);
    const targetSlot = daySlots[index];
    setWorkingHours(
      workingHours.map((wh) => (wh === targetSlot ? { ...wh, [field]: value } : wh))
    );
  };

  const removeSlot = (day, index) => {
    const daySlots = getSlotsForDay(day);
    const targetSlot = daySlots[index];
    setWorkingHours(workingHours.filter((wh) => wh !== targetSlot));
  };

  // Client-side pre-check mirroring the backend's _validateWorkingHours (Part 5) —
  // this is purely for immediate feedback; the backend re-validates authoritatively
  // regardless, exactly like the Zod/Joi duplication pattern from Part 16.
  const validateBeforeSave = () => {
    for (const day of DAYS.map((d) => d.key)) {
      const slots = getSlotsForDay(day).sort((a, b) => a.startTime.localeCompare(b.startTime));
      for (let i = 0; i < slots.length; i++) {
        if (slots[i].startTime >= slots[i].endTime) {
          return `On ${day}, start time must be before end time.`;
        }
        if (i > 0 && slots[i].startTime < slots[i - 1].endTime) {
          return `Overlapping working hours detected on ${day}.`;
        }
      }
    }
    return null;
  };

  const handleSaveWorkingHours = async () => {
    const error = validateBeforeSave();
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    setIsSaving(true);
    try {
      await axiosInstance.patch('/doctors/me/working-hours', { workingHours });
      toast.success('Working hours updated');
    } catch (err) {
      // Backend validation is authoritative — surface its error if our
      // client-side pre-check somehow missed something.
      toast.error(err.response?.data?.message || 'Failed to update working hours');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddBlockedDate = async () => {
    if (!newBlockedDate) return;
    try {
      await axiosInstance.post('/doctors/me/blocked-dates', { date: newBlockedDate, reason: newBlockedReason });
      setBlockedDates([...blockedDates, { date: newBlockedDate, reason: newBlockedReason }]);
      setNewBlockedDate('');
      setNewBlockedReason('');
      toast.success('Date blocked successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to block date');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900">Schedule Management</h1>

      <Card>
        <h2 className="font-semibold text-neutral-900 mb-4">Weekly Working Hours</h2>

        {validationError && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {validationError}
          </div>
        )}

        <div className="space-y-4">
          {DAYS.map(({ key, label }) => (
            <div key={key} className="border-b border-neutral-100 pb-4 last:border-0">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-sm text-neutral-900">{label}</p>
                <button
                  onClick={() => addSlot(key)}
                  className="text-xs text-primary-600 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add slot
                </button>
              </div>
              {getSlotsForDay(key).length === 0 ? (
                <p className="text-xs text-neutral-400">Not working this day</p>
              ) : (
                <div className="space-y-2">
                  {getSlotsForDay(key).map((slot, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="time"
                        value={slot.startTime}
                        onChange={(e) => updateSlot(key, i, 'startTime', e.target.value)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
                      />
                      <span className="text-neutral-400 text-sm">to</span>
                      <input
                        type="time"
                        value={slot.endTime}
                        onChange={(e) => updateSlot(key, i, 'endTime', e.target.value)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
                      />
                      <select
                        value={slot.slotDurationMinutes}
                        onChange={(e) => updateSlot(key, i, 'slotDurationMinutes', Number(e.target.value))}
                        className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm"
                      >
                        {[15, 20, 30, 45, 60].map((d) => <option key={d} value={d}>{d} min</option>)}
                      </select>
                      <button onClick={() => removeSlot(key, i)} className="p-1.5 text-neutral-400 hover:text-danger">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <Button onClick={handleSaveWorkingHours} isLoading={isSaving} icon={Save} className="mt-4">
          Save Working Hours
        </Button>
      </Card>

      <Card>
        <h2 className="font-semibold text-neutral-900 mb-4">Blocked Dates</h2>
        <div className="flex gap-2 mb-4">
          <Input type="date" value={newBlockedDate} onChange={(e) => setNewBlockedDate(e.target.value)} className="flex-1" />
          <Input
            placeholder="Reason (optional)"
            value={newBlockedReason}
            onChange={(e) => setNewBlockedReason(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleAddBlockedDate} icon={Plus}>Block</Button>
        </div>
        <div className="space-y-2">
          {blockedDates.map((bd, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2 bg-neutral-50 rounded-lg text-sm">
              <span>{new Date(bd.date).toLocaleDateString()}</span>
              <span className="text-neutral-500">{bd.reason || 'No reason given'}</span>
            </div>
          ))}
          {blockedDates.length === 0 && <p className="text-sm text-neutral-400">No blocked dates</p>}
        </div>
      </Card>
    </div>
  );
};

export default ScheduleManager;