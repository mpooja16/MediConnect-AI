import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { loginSchema } from './authSchemas';
import authApi from '../../api/authApi';
import useAuthStore from '../../store/authStore';

const roleRedirect = { patient: '/patient/dashboard', doctor: '/doctor/dashboard', admin: '/admin/dashboard' };

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (formData) => {
    setServerError(null);
    try {
      const { data } = await authApi.login(formData);
      setAuth(data.user, data.accessToken);

      // Redirect back to whatever page the user was trying to reach before
      // being bounced to /login (set by ProtectedRoute, Part 12), otherwise
      // send them to their role's default dashboard.
      const intendedDestination = location.state?.from?.pathname;
      navigate(intendedDestination || roleRedirect[data.user.role] || '/', { replace: true });
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed. Please try again.';
      setServerError(message);

      // Account-locked errors get a longer, more informative toast — the
      // user needs to actually read this one, not just glance at it.
      if (err.response?.data?.errorCode === 'ACCOUNT_LOCKED') {
        toast.error(message, { duration: 6000 });
      }
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-neutral-900 mb-1">Welcome back</h2>
      <p className="text-neutral-500 mb-8">Log in to your MediConnect AI account</p>

      {serverError && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-primary-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-500">
        Don't have an account?{' '}
        <Link to="/register" className="text-primary-600 font-medium hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;