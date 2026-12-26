import { Loader2 } from 'lucide-react';

const FullPageSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-neutral-50">
    <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
  </div>
);

export default FullPageSpinner;