import { useEffect, useState } from 'react';
import { Save, Sparkles } from 'lucide-react';
import { fetchPlatformSettings, updatePlatformSetting } from '../../services/admin/adminService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/FormFields';
import { LoadingSpinner } from '../../components/common/EmptyState';

export function AdminSettingsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [general, setGeneral] = useState({
    institution_name: 'LexisExam',
    allow_student_self_registration: true,
    show_unofficial_band_disclaimer: true,
  });
  const [aiSettings, setAiSettings] = useState({
    enabled: false,
    provider: 'none',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPlatformSettings()
      .then((map) => {
        if (map.general) setGeneral((prev) => ({ ...prev, ...map.general }));
        if (map.ai_evaluation) setAiSettings((prev) => ({ ...prev, ...map.ai_evaluation }));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        updatePlatformSetting('general', general, user.id),
        updatePlatformSetting('ai_evaluation', aiSettings, user.id),
      ]);
      toast.success('Platform settings saved');
    } catch (err) {
      toast.error('Failed to save settings', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading settings..." />;

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure institution branding and optional AI Writing evaluation defaults.
        </p>
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">General Settings</h2>
        <Input
          label="Institution Name"
          value={general.institution_name}
          onChange={(e) => setGeneral((p) => ({ ...p, institution_name: e.target.value }))}
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={general.show_unofficial_band_disclaimer}
            onChange={(e) =>
              setGeneral((p) => ({ ...p, show_unofficial_band_disclaimer: e.target.checked }))
            }
            className="rounded border-slate-300"
          />
          Show unofficial IELTS score estimate disclaimer on student results
        </label>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-600" />
          <h2 className="text-base font-semibold text-navy-900">Optional AI Writing Evaluation</h2>
        </div>
        <p className="text-xs text-slate-600">
          AI evaluation runs strictly in the Supabase Edge Function (<code className="rounded bg-slate-100 px-1">evaluate-writing</code>). API keys must only be stored in Supabase Edge Function Secrets, never in frontend variables. When disabled or unconfigured, submissions go directly to the manual teacher grading queue.
        </p>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={aiSettings.enabled}
            onChange={(e) => setAiSettings((p) => ({ ...p, enabled: e.target.checked }))}
            className="rounded border-slate-300"
          />
          Enable optional AI-assisted Writing suggestions
        </label>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Configured Provider</label>
          <select
            value={aiSettings.provider}
            onChange={(e) => setAiSettings((p) => ({ ...p, provider: e.target.value }))}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="none">None (Manual Teacher Grading Only)</option>
            <option value="gemini">Google Gemini (via Edge Function Secret)</option>
            <option value="openai">OpenAI-compatible (via Edge Function Secret)</option>
          </select>
        </div>
      </Card>

      <Button type="submit" loading={saving}>
        <Save className="h-4 w-4" />
        Save Settings
      </Button>
    </form>
  );
}
