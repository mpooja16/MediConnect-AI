import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Mail, Lock, User, Phone } from 'lucide-react';

import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { registerSchema } from './authSchemas';
import authApi from '../../api/authApi';
import useAuthStore from '../../store/authStore';

const RegisterPage = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState(null);
  const [role, setRole] = useState('patient');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema), defaultValues: { role: 'patient' } });

  const watchedRole = watch('role', 'patient');

  const onSubmit = async (formData) => {
    setServerError(null);
    try {
      const { data } = await authApi.register(formData);
      setAuth(data.user, data.accessToken);
      navigate(formData.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-neutral-900 mb-1">Create your account</h2>
      <p className="text-neutral-500 mb-6">Join MediConnect AI as a patient or doctor</p>

      {/* Role toggle — deliberately NOT a dropdown; this is the single most
          important choice on the form and deserves visual prominence */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {['patient', 'doctor'].map((r) => (
          <label
            key={r}
            className={`cursor-pointer rounded-xl border-2 px-4 py-3 text-center capitalize font-medium transition-colors ${
              watchedRole === r
                ? 'border-primary-600 bg-primary-50 text-primary-700'
                : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
            }`}
          >
            <input type="radio" value={r} {...register('role')} className="sr-only" onClick={() => setRole(r)} />
            {r}
          </label>
        ))}
      </div>

      {serverError && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Full name" icon={User} error={errors.name?.message} {...register('name')} />
        <Input label="Email address" type="email" icon={Mail} error={errors.email?.message} {...register('email')} />
        <Input label="Phone number" icon={Phone} placeholder="+91XXXXXXXXXX" error={errors.phone?.message} {...register('phone')} />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Password" type="password" icon={Lock} error={errors.password?.message} {...register('password')} />
          <Input label="Confirm password" type="password" icon={Lock} error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        </div>

        {watchedRole === 'patient' && (
          <div className="grid grid-cols-2 gap-4 animate-slide-up">
            <Input label="Date of birth" type="date" error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Gender</label>
              <select
                className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                {...register('gender')}
              >
                <option value="">Select...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>
          </div>
        )}

        {watchedRole === 'doctor' && (
          <div className="grid grid-cols-2 gap-4 animate-slide-up">
            <Input label="Specialization" error={errors.specialization?.message} {...register('specialization')} />
            <Input label="Medical license number" error={errors.licenseNumber?.message} {...register('licenseNumber')} />
          </div>
        )}

        {watchedRole === 'doctor' && (
          <p className="text-xs text-neutral-500 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Your account will need admin verification before you appear in patient searches or can accept appointments.
          </p>
        )}

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-500">
        Already have an account?{' '}
        <Link to="/login" className="text-primary-600 font-medium hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;