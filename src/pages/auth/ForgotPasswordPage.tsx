import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';

const ForgotPasswordPage: React.FC = () => (
  <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-800 sm:p-8">
    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
      <Mail className="h-6 w-6" aria-hidden="true" />
    </div>
    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Password recovery</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
      Password recovery is not available in this frontend-only demo. No account credentials or reset emails are handled here.
    </p>
    <Link to="/login" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-700">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to sign in
    </Link>
  </div>
);

export default ForgotPasswordPage;
