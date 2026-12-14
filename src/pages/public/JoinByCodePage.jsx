import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ArrowRight, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { joinSessionByCode } from '../../services/sessions/sessionService';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/FormFields';

export function JoinByCodePage() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    if (!code.trim()) {
      setError('Please enter an examination access code.');
      return;
    }

    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/join' } } });
      return;
    }

    setLoading(true);
    try {
      const session = await joinSessionByCode(code);
      navigate(`/student/exam/${session.exam_id}/instructions?sessionId=${session.session_id}`);
    } catch (err) {
      setError(err.message || 'Could not validate access code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-navy-900">Join Examination Session</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter the unique access code provided by your teacher or institution to enter a scheduled group examination.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleJoin} className="mt-6 space-y-4">
          <Input
            label="Session Access Code"
            placeholder="e.g. IELTS-8492"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="font-mono"
            required
          />

          <Button type="submit" className="w-full" loading={loading}>
            {isAuthenticated ? 'Verify Code & Continue' : 'Sign In to Join'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <span>
            Access codes are validated on the server against session schedules and participant capacity.
          </span>
        </div>
      </div>
    </div>
  );
}
