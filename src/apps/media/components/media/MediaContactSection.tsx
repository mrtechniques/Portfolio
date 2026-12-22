'use client';

import { useState } from 'react';
import {
  Mail,
  Send,
  Check,
  ExternalLink,
  MapPin,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { InstagramIcon } from '@media/components/common/Icons';
import { ContactConfig } from '@media/types/media';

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

function normalizeWhatsAppNumber(raw?: string): string {
  const digits = (raw || '919567272816').replace(/\D/g, '');
  return digits || '919567272816';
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
  const [status, setStatus] = useState<'idle' | 'ready' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const waNumber = normalizeWhatsAppNumber(contact.whatsappNumber);

  const directWhatsAppUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Hi MR TECHNIQUES, I would like to discuss a photography / videography project.'
  )}`;

  const selectedCategoryLabel =
    contact.categories.find((c) => c.value === values.category)?.label || values.category;

  const composedMessage = `Hi MR TECHNIQUES!

Name: ${values.name.trim()}
Contact: ${values.email.trim()}
Category: ${selectedCategoryLabel}
Subject: ${values.subject.trim()}

Message:
${values.message.trim()}`;

  const prefilledWhatsAppUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    composedMessage
  )}`;

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!values.name.trim()) next.name = 'Please enter your name.';
    if (!values.email.trim()) next.email = 'Please enter your email or phone number.';
    if (!values.subject.trim()) next.subject = 'Please add a short subject.';
    if (values.message.trim().length < 5) {
      next.message = 'Please enter a short message.';
    }
    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setStatus('error');
      setStatusMessage('Please fill in the highlighted fields before continuing.');
      return;
    }

    setStatus('ready');
    setStatusMessage(
      'WhatsApp is opening with your message pre-filled — just press Send / Enter.'
    );
    window.open(prefilledWhatsAppUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="contact"
      className="relative py-20 sm:py-24 bg-[#08080b] border-t border-zinc-900 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs tracking-widest uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
            {contact.eyebrow}
          </div>
          <h2 className="font-display font-normal text-4xl sm:text-5xl text-white tracking-wide">
            {contact.heading} <span className="text-emerald-400">{contact.headingAccent}</span>
          </h2>
          <p className="font-serif-editorial italic text-lg text-zinc-400 leading-relaxed">
            Reach out directly on WhatsApp or prepare your enquiry below — it opens WhatsApp ready to send.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Direct Channels: WhatsApp Primary + Instagram */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 sm:p-7 rounded-3xl glass-panel border border-emerald-500/30 space-y-5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-400 flex items-center gap-2 tracking-wider uppercase font-medium">
                  <MessageSquare className="w-4 h-4" />
                  WhatsApp Direct
                </span>
                <span className="text-emerald-400 text-[10px] tracking-widest uppercase">
                  {contact.availabilityLabel}
                </span>
              </div>

              <p className="text-sm text-zinc-300 leading-relaxed">
                Fastest way to check availability, discuss shoots, or request a quote.
              </p>

              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-2 transition-colors shadow-[0_0_24px_rgba(16,185,129,0.25)]"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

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
                  <div className="font-display text-base text-white">
                    @{contact.instagramHandle}
                  </div>
                  <div className="text-[11px] text-zinc-400">Instagram profile</div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-rose-400 transition-colors" />
            </a>

            <a
              href={`mailto:${contact.email}`}
              className="p-5 rounded-2xl glass-panel border border-white/[0.08] hover:border-cyan-500/40 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-base text-white truncate">
                    {contact.email}
                  </div>
                  <div className="text-[11px] text-zinc-400">Email</div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-cyan-400 transition-colors shrink-0" />
            </a>

            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/[0.06] flex items-center gap-2 text-xs text-zinc-400">
              <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span>{contact.locationLabel}</span>
            </div>
          </div>

          {/* Enquiry Form → Pre-fills WhatsApp */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl glass-panel border border-white/[0.08] p-6 sm:p-8 shadow-2xl">
              <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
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
                      className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 text-sm transition-all ${
                        errors.name
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-white/[0.1] focus:border-emerald-400 focus:ring-emerald-400'
                      }`}
                    />
                    {errors.name && <p className="text-[11px] text-rose-400">{errors.name}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="media-email" className="text-zinc-400 block uppercase tracking-wider">
                      Phone / Contact *
                    </label>
                    <input
                      id="media-email"
                      type="text"
                      value={values.email}
                      onChange={(e) => setValues({ ...values, email: e.target.value })}
                      placeholder="Your phone number or email"
                      className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 text-sm transition-all ${
                        errors.email
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-white/[0.1] focus:border-emerald-400 focus:ring-emerald-400'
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
                      placeholder="Project title or shoot date"
                      className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 text-sm transition-all ${
                        errors.subject
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-white/[0.1] focus:border-emerald-400 focus:ring-emerald-400'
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
                      className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/[0.1] text-white focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 text-sm cursor-pointer"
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
                    className={`w-full px-4 py-3 rounded-xl bg-zinc-950/80 border text-white placeholder-zinc-600 focus:outline-none focus:ring-1 text-sm transition-all resize-y ${
                      errors.message
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                        : 'border-white/[0.1] focus:border-emerald-400 focus:ring-emerald-400'
                    }`}
                  />
                  {errors.message && <p className="text-[11px] text-rose-400">{errors.message}</p>}
                </div>

                {status !== 'idle' && statusMessage && (
                  <div
                    role="status"
                    className={`p-4 rounded-xl border text-xs leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      status === 'ready'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {status === 'ready' ? (
                        <Check className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{statusMessage}</span>
                    </div>
                    {status === 'ready' && (
                      <a
                        href={prefilledWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black font-semibold whitespace-nowrap text-center hover:bg-emerald-400 transition-colors"
                      >
                        Open WhatsApp →
                      </a>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_25px_rgba(16,185,129,0.25)]"
                >
                  <Send className="w-4 h-4" />
                  <span>Continue to WhatsApp</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
