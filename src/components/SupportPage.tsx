import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Mail, Send } from 'lucide-react';

const FAQS = [
  {
    q: 'How does CineBook prevent two guests from booking the same seat?',
    a: 'Every seat reservation is executed inside a PostgreSQL database transaction with row-level locking and a unique composite constraint per show and seat. If two users attempt to confirm the same seat simultaneously, only the first transaction commits and the second is safely notified to choose another seat.',
  },
  {
    q: 'Are payments on CineBook real financial charges?',
    a: 'No. Checkout on CineBook uses a simulated payment step (Simulated UPI, Card, or NetBanking) designed for demonstration and academic review. No real money is charged.',
  },
  {
    q: 'Can I cancel a confirmed booking and release my seats?',
    a: 'Yes. Open My Bookings from the top navigation bar, locate any confirmed reservation, and click Cancel. Your booking status updates to Cancelled and the seats immediately reopen on the auditorium seat map.',
  },
  {
    q: 'How do I download my digital ticket?',
    a: 'Immediately after booking confirmation—or anytime inside My Bookings—click Download Ticket / Download Pass to save an offline-ready digital pass containing your unique Booking ID and auditorium details.',
  },
];

export function SupportPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'Failed to send message.');
        return;
      }
      onNotify('success', data.message || 'Message received!');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      onNotify('error', 'Network error while submitting contact form.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      {/* About Section */}
      <section className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          About CineBook &amp; Guest Support
        </h1>
        <p className="mt-4 text-base text-slate-300 leading-relaxed">
          CineBook is a full-stack cinema ticketing platform crafted to deliver effortless showtime discovery, real-time auditorium seat maps, and instant digital ticket passes across premier multiplexes in India.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* FAQ Section */}
        <section className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white mb-4">
            Frequently Asked Questions
          </h2>
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02]"
                >
                  <span className="text-sm font-semibold text-white">{item.q}</span>
                  {open ? (
                    <ChevronUp className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-white/10 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Contact Form */}
        <section className="lg:col-span-6 rounded-xl bg-[#0B101D] border border-white/10 p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <Mail className="w-5 h-5 text-rose-500" />
            <h2 className="font-display text-2xl font-bold text-white">
              Contact CineBook Concierge
            </h2>
          </div>
          <p className="text-sm text-slate-400 mb-6">
            Have a question about a group booking, cinema accessibility, or theater partnership? Send us a message.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Riya Verma"
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="riya@example.com"
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Subject
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Group booking inquiry"
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details of your request..."
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send Inquiry
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
