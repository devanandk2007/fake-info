import { useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Printer } from 'lucide-react';
import {
  buildPrintableConfirmationText,
  EVENT_INFO,
  type FullRegistrationRecord,
} from '../shared/hackathon';
import type { AppRoute } from '../components/Navbar';

interface SuccessPageProps {
  record: FullRegistrationRecord | null;
  onNavigate: (route: AppRoute) => void;
  onRegisterAnother: () => void;
}

export function SuccessPage({ record, onNavigate, onRegisterAnother }: SuccessPageProps) {
  const [copied, setCopied] = useState(false);

  if (!record) {
    return (
      <main className="flex-1 bg-[#FAFAFA]">
        <div className="mx-auto max-w-xl px-5 py-20 text-center sm:px-8">
          <h1 className="font-display text-2xl font-bold text-[#0A0B0F]">
            No confirmation found
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Complete the registration form to generate your unique participant ID and confirmation
            summary.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="rounded-lg bg-[#0A0B0F] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E2433] cursor-pointer"
            >
              Go to Registration
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </main>
    );
  }

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(record.registrationId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted browser contexts
    }
  };

  const handleDownload = () => {
    const content = buildPrintableConfirmationText(record);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.registrationId}-confirmation.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="flex-1 bg-[#FAFAFA]">
      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        {/* Confirmation Header */}
        <div className="text-center no-print">
          <div className="animate-check-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white shadow-sm">
            <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-[#0A0B0F] sm:text-4xl">
            Registration confirmed
          </h1>
          <p className="mt-2 text-sm text-neutral-600 sm:text-base">
            Your entry for {EVENT_INFO.title} has been saved. Save your unique Registration ID for
            check-in.
          </p>
        </div>

        {/* Printable Confirmation Card */}
        <div className="print-only-card mt-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-neutral-500">Unique Registration ID</p>
              <div className="mt-1 flex items-center gap-2.5">
                <span className="font-mono text-2xl font-bold tracking-tight text-[#0A0B0F] tabular-nums">
                  {record.registrationId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  aria-label="Copy registration ID"
                  className="no-print inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 transition-colors hover:bg-neutral-50 cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              {copied && <p className="no-print mt-1 text-xs text-emerald-700">Copied to clipboard</p>}
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-medium text-neutral-500">Status</p>
              <p className="mt-1 text-sm font-semibold text-[#0A0B0F]">
                {record.status} Review
              </p>
              <p className="mt-0.5 text-xs text-neutral-500 tabular-nums">
                Submitted {new Date(record.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#0A0B0F]">
                Participant Summary
              </h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <SummaryRow label="Full Name" value={record.participant.fullName} />
                <SummaryRow label="Email" value={record.participant.email} />
                <SummaryRow label="Mobile" value={record.participant.mobileNumber} mono />
                {record.participant.whatsappNumber && (
                  <SummaryRow label="WhatsApp" value={record.participant.whatsappNumber} mono />
                )}
                <SummaryRow label="Date of Birth" value={record.participant.dateOfBirth} mono />
                {record.participant.gender && (
                  <SummaryRow label="Gender" value={record.participant.gender} />
                )}
              </dl>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-[#0A0B0F]">
                Academic & Track Summary
              </h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <SummaryRow label="College" value={record.participant.collegeName} />
                <SummaryRow
                  label="Department"
                  value={`${record.participant.department} · ${record.participant.currentYear}`}
                />
                <SummaryRow label="Degree" value={record.participant.degreeCourse} />
                <SummaryRow label="Location" value={record.participant.collegeLocation} />
                <SummaryRow label="Participation" value={record.participationType} />
                <SummaryRow
                  label="Domain"
                  value={
                    record.otherDomain ? `${record.domain} (${record.otherDomain})` : record.domain
                  }
                />
              </dl>
            </div>
          </div>

          <div className="mt-6 border-t border-neutral-100 pt-5">
            <h2 className="font-display text-sm font-semibold text-[#0A0B0F]">
              Project Idea & Skills
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-700">{record.projectIdea}</p>
            <p className="mt-2 text-xs text-neutral-500">
              Skills: {record.technicalSkills} · Previous hackathon experience:{' '}
              {record.previousExperience ? 'Yes' : 'No'}
            </p>
          </div>

          {record.team && (
            <div className="mt-6 border-t border-neutral-100 pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[#0A0B0F]">
                  Team: {record.team.teamName}
                </h2>
                <span className="text-xs text-neutral-500">
                  Leader: {record.team.leaderName} · {record.team.memberCount} members
                </span>
              </div>
              <div className="mt-3 divide-y divide-neutral-100 border-y border-neutral-100">
                {record.team.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between gap-1 py-2.5 text-sm sm:flex-row sm:items-center"
                  >
                    <span className="font-medium text-[#0A0B0F]">
                      {m.memberNumber}. {m.fullName}
                      {m.isLeader && (
                        <span className="ml-2 text-xs font-normal text-[#6D28D9]">Leader</span>
                      )}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {m.email} · {m.department} · {m.collegeName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 rounded-lg bg-[#FAFAFA] px-4 py-3 text-xs text-neutral-600">
            Event: {EVENT_INFO.eventDate} · {EVENT_INFO.venue}, {EVENT_INFO.campus}
          </div>
        </div>

        {/* Actions */}
        <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0A0B0F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E2433] cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Confirmation
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Confirmation
          </button>
          <button
            type="button"
            onClick={onRegisterAnother}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50 cursor-pointer"
          >
            Register Another
          </button>
        </div>

        <div className="no-print mt-6 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0A0B0F] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to {EVENT_INFO.title} Home
          </button>
        </div>
      </div>
    </main>
  );
}

function SummaryRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-2">
      <dt className="text-neutral-500">{label}</dt>
      <dd className={`text-[#0A0B0F] break-words ${mono ? 'font-mono text-xs tabular-nums pt-0.5' : ''}`}>
        {value}
      </dd>
    </div>
  );
}
