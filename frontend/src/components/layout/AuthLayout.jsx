import { Outlet } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';

const AuthLayout = () => (
  <div className="min-h-screen grid lg:grid-cols-2">
    {/* Left: branding panel — hidden on small screens to keep the form the focus on mobile */}
    <div className="hidden lg:flex flex-col justify-between bg-primary-700 p-12 text-white">
      <div className="flex items-center gap-2">
        <HeartPulse className="w-7 h-7" />
        <span className="text-xl font-semibold">MediConnect AI</span>
      </div>
      <div className="max-w-md">
        <h1 className="text-3xl font-bold leading-tight mb-4">
          Healthcare, connected and intelligent.
        </h1>
        <p className="text-primary-100">
          Book appointments, access your medical records, and chat with your doctor —
          all in one secure platform.
        </p>
      </div>
      <p className="text-sm text-primary-200">© {new Date().getFullYear()} MediConnect AI</p>
    </div>

    {/* Right: the actual form content */}
    <div className="flex items-center justify-center p-6 sm:p-12 bg-neutral-50">
      <div className="w-full max-w-md animate-fade-in">
        <Outlet />
      </div>
    </div>
  </div>
);

export default AuthLayout;