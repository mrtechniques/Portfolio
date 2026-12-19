'use client';

import { useState } from 'react';
import {
  Mail,
  Send,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { InstagramIcon } from '@/components/common/Icons';
import { ContactConfig } from '@/types/media';

interface MediaContactSectionProps {
  contact: ContactConfig;
}

interface FormValues {
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export default function MediaContactSection({ contact }: MediaContactSectionProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    email: '',
    subject: '',
    category: contact.categories[0]?.value || 'photography',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error' | 'backend-missing'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!values.name.trim()) next.name = 'Please enter your name.';
    if (!values.email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!values.subject.trim()) next.subject = 'Please add a short subject.';
    if (values.message.trim().length < 10) {
      next.message = 'Please include at least 10 characters in your message.';
    }
    return next;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setStatus('error');
      setStatusMessage('Please fix the highlighted fields before continuing.');
      return;
    }

    // Honest behavior: never fake a submission when no backend endpoint exists.
    if (!contact.formEndpointUrl) {
      setStatus('backend-missing');
      setStatusMessage(
        'No backend mail endpoint is connected yet in Phase 1. Your message was validated locally — use the direct email link below to send it right now.'
      );
      return;
    }

    try {
      setStatus('submitting');
      setStatusMessage('');
      const res = await fetch(contact.formEndpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        throw new Error(`Submission failed (${res.status})`);
      }

      setStatus('success');
      setStatusMessage('Your enquiry has been received. Thank you for reaching out.');
      setValues({
        name: '',
        email: '',
        subject: '',
        category: contact.categories[0]?.value || 'photography',
        message: '',
      });
    } catch {
      setStatus('error');
      setStatusMessage('Unable to send your enquiry right now. Please try email directly.');
    }
  };

  const mailtoUrl = `mailto:${contact.email}?subject=${encodeURIComponent(
    values.subject || 'MR TECHNIQUES Media Enquiry'
  )}&body=${encodeURIComponent(
    `Name: ${values.name}\nEmail: ${values.email}\nCategory: ${values.category}\n\n${values.message}`
  )}`;

  const whatsappUrl = contact.whatsappNumber
    ? `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
        'Hi MR TECHNIQUES, I would like to discuss a photography/videography project.'
      )}`
    : null;

  return (
    <section
      id="contact"
      className="relative py-20 sm:py-24 bg-[#08080b] border-t border-zinc-900 tech-grid-bg scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono tracking-widest uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
            {contact.eyebrow}
          </div>
          <h2 className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight">
            {contact.heading} <span className="text-emerald-400">{contact.headingAccent}</span>
          </h2>
          <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
            {contact.description}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Direct Channels */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-3xl glass-panel border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-400 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  OFFICIAL EMAIL
                </span>
                <span className="text-emerald-400">{contact.availabilityLabel}</span>
              </div>
              <div className="font-mono text-sm text-white break-all">
                {contact.email}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="py-2.5 px-3 rounded-xl text-xs font-mono bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/[0.08] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <a
                  href={`mailto:${contact.email}`}
                  className="py-2.5 px-3 rounded-xl text-xs font-mono bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Mail App</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-5 rounded-2xl glass-panel border border-emerald-500/30 hover:border-emerald-400/60 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-white">WhatsApp Direct</div>
                    <div className="text-[11px] font-mono text-zinc-400">External quick chat</div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-emerald-400 transition-colors" />
              </a>
            )}

            <a
              href={`https://instagram.com/${contact.instagramHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-5 rounded-2xl glass-panel border border-white/[0.08] hover:border-rose-500/40 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <InstagramIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    @{contact.instagramHandle}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400">Instagram profile</div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-rose-400 transition-colors" />
            </a>

            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/[0.06] flex items-center gap-2 text-xs font-mono text-zinc-400">
              <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span>{contact.locationLabel}</span>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl glass-panel border border-white/[0.08] p-6 sm:p-8 shadow-2xl">
              <form onSubmit={handleSubmit} noValidate className="space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="media-name" className="text-zinc-400 block uppercase tracking-wider">
                      Name *
                    </label>
                    <input
                      id="media-name"
                      type="text"
                      value={values.name}
                      onChange={(e) => setValues({ ...values, name: e.target.value })}
                      placeholder="Your name"
                      className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 font-sans text-sm transition-all ${
                        errors.name
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-white/[0.1] focus:border-cyan-400 focus:ring-cyan-400'
                      }`}
                    />
                    {errors.name && <p className="text-[11px] text-rose-400">{errors.name}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="media-email" className="text-zinc-400 block uppercase tracking-wider">
                      Email *
                    </label>
                    <input
                      id="media-email"
                      type="email"
                      value={values.email}
                      onChange={(e) => setValues({ ...values, email: e.target.value })}
                      placeholder="you@example.com"
                      className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 font-sans text-sm transition-all ${
                        errors.email
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-white/[0.1] focus:border-cyan-400 focus:ring-cyan-400'
                      }`}
                    />
                    {errors.email && <p className="text-[11px] text-rose-400">{errors.email}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="media-subject" className="text-zinc-400 block uppercase tracking-wider">
                      Subject *
                    </label>
                    <input
                      id="media-subject"
                      type="text"
                      value={values.subject}
                      onChange={(e) => setValues({ ...values, subject: e.target.value })}
                      placeholder="Project title or brief subject"
                      className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 font-sans text-sm transition-all ${
                        errors.subject
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-white/[0.1] focus:border-cyan-400 focus:ring-cyan-400'
                      }`}
                    />
                    {errors.subject && <p className="text-[11px] text-rose-400">{errors.subject}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="media-category" className="text-zinc-400 block uppercase tracking-wider">
                      Enquiry Category *
                    </label>
                    <select
                      id="media-category"
                      value={values.category}
                      onChange={(e) => setValues({ ...values, category: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/[0.1] text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 font-sans text-sm cursor-pointer"
                    >
                      {contact.categories.map((cat) => (
                        <option key={cat.id} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="media-message" className="text-zinc-400 block uppercase tracking-wider">
                    Message *
                  </label>
                  <textarea
                    id="media-message"
                    rows={5}
                    value={values.message}
                    onChange={(e) => setValues({ ...values, message: e.target.value })}
                    placeholder="Share project scope, preferred dates, location, and deliverables..."
                    className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 font-sans text-sm transition-all resize-y ${
                      errors.message
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                        : 'border-white/[0.1] focus:border-cyan-400 focus:ring-cyan-400'
                    }`}
                  />
                  {errors.message && <p className="text-[11px] text-rose-400">{errors.message}</p>}
                </div>

                {/* Status / Error / Backend Notice */}
                {status !== 'idle' && statusMessage && (
                  <div
                    role="status"
                    className={`p-4 rounded-xl border text-xs leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      status === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : status === 'backend-missing'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {status === 'success' ? (
                        <Check className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{statusMessage}</span>
                    </div>
                    {status === 'backend-missing' && (
                      <a
                        href={mailtoUrl}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-semibold whitespace-nowrap text-center hover:bg-amber-300 transition-colors"
                      >
                        Open Email Draft →
                      </a>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="w-full py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-black font-mono text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_25px_rgba(16,185,129,0.25)]"
                >
                  <Send className="w-4 h-4" />
                  <span>{status === 'submitting' ? 'Sending...' : 'Send Enquiry'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
