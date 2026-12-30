import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { CHILD_AGE_OPTIONS, type ChildAgeOption, type LeadFormInput } from '../types/lead';
import { LEAD_CONSTRAINTS, validateLeadInput } from '../utils/leadValidation';
import { submitPublicLead } from '../services/leadsService';

interface ConfirmationState {
  referenceCode: string;
  parentName: string;
  childAge: ChildAgeOption;
}

export function LeadCaptureForm() {
  const [form, setForm] = useState<LeadFormInput>({
    parentName: '',
    mobile: '',
    email: '',
    childAge: '',
    city: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFormInput, string>>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);

  const handleChange = (field: keyof LeadFormInput, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateLeadInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const saved = await submitPublicLead(form);
      setConfirmation({
        referenceCode: saved.referenceCode,
        parentName: saved.parentName,
        childAge: saved.childAge,
      });
      setForm({
        parentName: '',
        mobile: '',
        email: '',
        childAge: '',
        city: '',
      });
    } catch (error) {
      console.error('Lead submission error:', error);
      setSubmitError(
        'We could not save your registration right now. Please check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-white rounded-2xl p-8 md:p-10 text-slate-900 border border-slate-200/80"
      >
        <div className="w-12 h-12 rounded-xl bg-[#E9F6F2] text-[#0F6B5C] flex items-center justify-center mb-5">
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-2xl font-bold text-[#0B3568] mb-2">
          Your seat request is saved
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          Thank you, <span className="font-semibold text-slate-900">{confirmation.parentName}</span>.
          We have recorded your interest for the{' '}
          <span className="font-semibold text-slate-900">{confirmation.childAge}</span> group and
          will share joining details shortly.
        </p>

        <div className="border-t border-b border-slate-200 py-4 mb-6 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div>
            <div className="text-xs text-slate-500 mb-0.5">Reference code</div>
            <div className="font-mono font-semibold text-[#0B3568] tabular-nums">
              {confirmation.referenceCode}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-0.5">Session</div>
            <div className="font-medium text-slate-900">Sunday, 3 Jan 2027 · 11:45 AM</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmation(null)}
          className="text-sm font-semibold text-[#0B3568] hover:text-[#EE5649] transition-colors cursor-pointer"
        >
          Register another child
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white rounded-2xl p-7 md:p-9 text-slate-900 border border-slate-200/80"
    >
      <div className="mb-6">
        <h3 className="font-display text-2xl font-bold text-[#0B3568] tracking-tight mb-1.5">
          Reserve your spot
        </h3>
        <p className="text-sm text-slate-600">
          Share your details and our team will reach out with joining instructions.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="lead-parent-name"
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Parent / guardian name <span className="text-[#EE5649]">*</span>
          </label>
          <input
            id="lead-parent-name"
            name="parentName"
            type="text"
            required
            maxLength={LEAD_CONSTRAINTS.parentNameMax}
            value={form.parentName}
            onChange={(e) => handleChange('parentName', e.target.value)}
            placeholder="Your full name"
            aria-invalid={Boolean(errors.parentName)}
            aria-describedby={errors.parentName ? 'lead-parent-name-error' : undefined}
            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3568]/20 focus:border-[#0B3568] transition-colors ${
              errors.parentName ? 'border-[#DC2626]' : 'border-slate-300'
            }`}
          />
          {errors.parentName && (
            <p id="lead-parent-name-error" className="mt-1.5 text-xs font-medium text-[#DC2626]">
              {errors.parentName}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="lead-mobile"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Mobile number <span className="text-[#EE5649]">*</span>
            </label>
            <input
              id="lead-mobile"
              name="mobile"
              type="tel"
              required
              maxLength={LEAD_CONSTRAINTS.mobileMax}
              value={form.mobile}
              onChange={(e) => handleChange('mobile', e.target.value)}
              placeholder="+91 98765 43210"
              aria-invalid={Boolean(errors.mobile)}
              aria-describedby={errors.mobile ? 'lead-mobile-error' : undefined}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3568]/20 focus:border-[#0B3568] transition-colors tabular-nums ${
                errors.mobile ? 'border-[#DC2626]' : 'border-slate-300'
              }`}
            />
            {errors.mobile && (
              <p id="lead-mobile-error" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {errors.mobile}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="lead-child-age"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Child&apos;s age <span className="text-[#EE5649]">*</span>
            </label>
            <select
              id="lead-child-age"
              name="childAge"
              required
              value={form.childAge}
              onChange={(e) => handleChange('childAge', e.target.value)}
              aria-invalid={Boolean(errors.childAge)}
              aria-describedby={errors.childAge ? 'lead-child-age-error' : undefined}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3568]/20 focus:border-[#0B3568] transition-colors ${
                errors.childAge ? 'border-[#DC2626]' : 'border-slate-300'
              } ${form.childAge === '' ? 'text-slate-500' : 'text-slate-900'}`}
            >
              <option value="">Select age</option>
              {CHILD_AGE_OPTIONS.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>
            {errors.childAge && (
              <p id="lead-child-age-error" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {errors.childAge}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="lead-email"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Email <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="lead-email"
              name="email"
              type="email"
              maxLength={LEAD_CONSTRAINTS.emailMax}
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="name@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'lead-email-error' : undefined}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3568]/20 focus:border-[#0B3568] transition-colors ${
                errors.email ? 'border-[#DC2626]' : 'border-slate-300'
              }`}
            />
            {errors.email && (
              <p id="lead-email-error" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="lead-city"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              City <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="lead-city"
              name="city"
              type="text"
              maxLength={LEAD_CONSTRAINTS.cityMax}
              value={form.city}
              onChange={(e) => handleChange('city', e.target.value)}
              placeholder="e.g. Pune"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3568]/20 focus:border-[#0B3568] transition-colors"
            />
          </div>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#DC2626]/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
        >
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#EE5649] px-5 py-3 text-sm font-semibold text-white hover:bg-[#D94538] disabled:opacity-70 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Saving your spot...
          </>
        ) : (
          <>
            Submit interest
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </>
        )}
      </button>

      <p className="mt-3 text-xs text-slate-500 text-center">
        Submissions are securely saved for organizer follow-up only.
      </p>
    </form>
  );
}
