import { useMemo, useState } from 'react';
import { AlertCircle, Check, Copy, Loader2, User, Users } from 'lucide-react';
import {
  EVENT_INFO,
  GENDER_OPTIONS,
  HACKATHON_DOMAINS,
  registrationSubmissionSchema,
  YEARS_OF_STUDY,
  type FullRegistrationRecord,
  type HackathonDomain,
  type ParticipationType,
} from '../shared/hackathon';

interface RegisterPageProps {
  onSuccess: (record: FullRegistrationRecord) => void;
}

interface MemberDraft {
  fullName: string;
  email: string;
  department: string;
  collegeName: string;
}

const EMPTY_MEMBER = (): MemberDraft => ({
  fullName: '',
  email: '',
  department: '',
  collegeName: '',
});

const inputClass =
  'mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#0A0B0F] placeholder:text-neutral-400 transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15';

const errorInputClass =
  'mt-1.5 w-full rounded-lg border border-red-400 bg-white px-3.5 py-2.5 text-sm text-[#0A0B0F] placeholder:text-neutral-400 transition-colors focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/15';

const labelClass = 'block text-sm font-medium text-neutral-800';

export function RegisterPage({ onSuccess }: RegisterPageProps) {
  // Section A: Personal Information
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  // Section B: Educational Information
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [currentYear, setCurrentYear] = useState('');
  const [degreeCourse, setDegreeCourse] = useState('');
  const [collegeLocation, setCollegeLocation] = useState('');
  const [studentIdRoll, setStudentIdRoll] = useState('');

  // Section C: Hackathon Information
  const [participationType, setParticipationType] = useState<ParticipationType>('Individual');
  const [domain, setDomain] = useState<HackathonDomain>('Artificial Intelligence & Machine Learning');
  const [otherDomain, setOtherDomain] = useState('');
  const [projectIdea, setProjectIdea] = useState('');
  const [previousExperience, setPreviousExperience] = useState<boolean>(false);
  const [technicalSkills, setTechnicalSkills] = useState('');

  // Section D: Team Information (only shown when Team is selected)
  const [teamName, setTeamName] = useState('');
  const [teamLeaderName, setTeamLeaderName] = useState('');
  const [memberCount, setMemberCount] = useState<number>(2);
  const [members, setMembers] = useState<MemberDraft[]>([
    EMPTY_MEMBER(),
    EMPTY_MEMBER(),
    EMPTY_MEMBER(),
    EMPTY_MEMBER(),
  ]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sectionCompletion = useMemo(() => {
    const personalDone =
      fullName.trim().length >= 2 &&
      Boolean(dateOfBirth) &&
      email.includes('@') &&
      mobileNumber.replace(/\D/g, '').length >= 10;

    const educationDone =
      collegeName.trim().length >= 2 &&
      department.trim().length >= 2 &&
      Boolean(currentYear) &&
      degreeCourse.trim().length >= 2 &&
      collegeLocation.trim().length >= 2;

    const hackathonDone =
      Boolean(domain) &&
      (domain !== 'Other' || otherDomain.trim().length >= 2) &&
      projectIdea.trim().length >= 15 &&
      technicalSkills.trim().length >= 2;

    const activeMembers = members.slice(0, memberCount);
    const teamDone =
      participationType === 'Individual' ||
      (teamName.trim().length >= 2 &&
        teamLeaderName.trim().length >= 2 &&
        activeMembers.every(
          (m) =>
            m.fullName.trim().length >= 2 &&
            m.email.includes('@') &&
            m.department.trim().length >= 2 &&
            m.collegeName.trim().length >= 2
        ));

    const total = participationType === 'Team' ? 4 : 3;
    const completed =
      (personalDone ? 1 : 0) +
      (educationDone ? 1 : 0) +
      (hackathonDone ? 1 : 0) +
      (participationType === 'Team' && teamDone ? 1 : 0);

    return {
      personalDone,
      educationDone,
      hackathonDone,
      teamDone,
      percent: Math.round((completed / total) * 100),
      completed,
      total,
    };
  }, [
    fullName,
    dateOfBirth,
    email,
    mobileNumber,
    collegeName,
    department,
    currentYear,
    degreeCourse,
    collegeLocation,
    domain,
    otherDomain,
    projectIdea,
    technicalSkills,
    participationType,
    teamName,
    teamLeaderName,
    memberCount,
    members,
  ]);

  const updateMember = (index: number, field: keyof MemberDraft, value: string) => {
    setMembers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
    const key = `teamMembers.${index}.${field}`;
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleCopyLeaderToMember1 = () => {
    const leaderFullName = (teamLeaderName || fullName).trim();
    if (!teamLeaderName && fullName.trim()) {
      setTeamLeaderName(fullName.trim());
    }
    setMembers((prev) => {
      const next = [...prev];
      next[0] = {
        fullName: leaderFullName,
        email: email.trim(),
        department: department.trim(),
        collegeName: collegeName.trim(),
      };
      return next;
    });
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy['teamMembers.0.fullName'];
      delete copy['teamMembers.0.email'];
      delete copy['teamMembers.0.department'];
      delete copy['teamMembers.0.collegeName'];
      delete copy['teamLeaderName'];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const payload = {
      fullName,
      dateOfBirth,
      gender: gender || '',
      email,
      mobileNumber,
      whatsappNumber: whatsappNumber || '',
      collegeName,
      department,
      currentYear,
      degreeCourse,
      collegeLocation,
      studentIdRoll: studentIdRoll || '',
      participationType,
      domain,
      otherDomain: domain === 'Other' ? otherDomain : '',
      projectIdea,
      previousExperience,
      technicalSkills,
      ...(participationType === 'Team'
        ? {
            teamName,
            teamLeaderName,
            memberCount,
            teamMembers: members.slice(0, memberCount).map((m, idx) => ({
              memberNumber: idx + 1,
              fullName: m.fullName,
              email: m.email,
              department: m.department,
              collegeName: m.collegeName,
            })),
          }
        : {}),
    };

    const parsed = registrationSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        if (!errs[key]) {
          errs[key] = issue.message;
        }
      }
      setFieldErrors(errs);
      setFormError('Please correct the highlighted fields below before submitting.');
      const firstErrorKey = Object.keys(errs)[0];
      if (firstErrorKey) {
        const targetEl = document.querySelector(`[data-field="${firstErrorKey}"]`);
        targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
          setFieldErrors(data.fieldErrors);
        }
        setFormError(
          data?.error || 'Could not submit your registration. Please check your connection and try again.'
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (data?.registration) {
        onSuccess(data.registration as FullRegistrationRecord);
      } else {
        setFormError('Unexpected response from server. Please try again.');
      }
    } catch {
      setFormError('Network error while saving your registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 bg-[#FAFAFA]">
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Heading */}
        <div className="mb-8">
          <p className="text-sm font-medium text-[#2563EB]">{EVENT_INFO.title}</p>
          <h1 className="font-display text-balance mt-1.5 text-3xl font-bold tracking-tight text-[#0A0B0F] sm:text-4xl">
            Participant Registration
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base">
            Complete all required fields marked with an asterisk (*). Your unique registration ID
            will be generated immediately upon submission.
          </p>
        </div>

        {/* Sticky Progress Indicator */}
        <div className="mb-8 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-neutral-600">
            <span>
              Form progress · {sectionCompletion.completed} of {sectionCompletion.total} sections
              complete
            </span>
            <span className="font-mono tabular-nums text-[#0A0B0F]">
              {sectionCompletion.percent}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#6D28D9] transition-all duration-300"
              style={{ width: `${sectionCompletion.percent}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <ProgressStep label="A. Personal" done={sectionCompletion.personalDone} />
            <ProgressStep label="B. Education" done={sectionCompletion.educationDone} />
            <ProgressStep label="C. Hackathon" done={sectionCompletion.hackathonDone} />
            {participationType === 'Team' && (
              <ProgressStep label="D. Team" done={sectionCompletion.teamDone} />
            )}
          </div>
        </div>

        {/* Error banner */}
        {formError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {/* Section A: Personal Information */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-8">
            <div className="border-b border-neutral-100 pb-4">
              <h2 className="font-display text-lg font-semibold text-[#0A0B0F]">
                A. Personal Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Primary participant contact details for event communication.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2" data-field="fullName">
                <label htmlFor="fullName" className={labelClass}>
                  Full Name *
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('fullName');
                  }}
                  className={fieldErrors.fullName ? errorInputClass : inputClass}
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                )}
              </div>

              <div data-field="dateOfBirth">
                <label htmlFor="dateOfBirth" className={labelClass}>
                  Date of Birth *
                </label>
                <input
                  id="dateOfBirth"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => {
                    setDateOfBirth(e.target.value);
                    clearFieldError('dateOfBirth');
                  }}
                  className={fieldErrors.dateOfBirth ? errorInputClass : inputClass}
                />
                {fieldErrors.dateOfBirth && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.dateOfBirth}</p>
                )}
              </div>

              <div data-field="gender">
                <label htmlFor="gender" className={labelClass}>
                  Gender <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select option</option>
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2" data-field="email">
                <label htmlFor="email" className={labelClass}>
                  Email Address *
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="student@university.edu"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  className={fieldErrors.email ? errorInputClass : inputClass}
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                ) : (
                  <p className="mt-1 text-xs text-neutral-500">
                    Each email address may only be used for one registration.
                  </p>
                )}
              </div>

              <div data-field="mobileNumber">
                <label htmlFor="mobileNumber" className={labelClass}>
                  Mobile Number *
                </label>
                <input
                  id="mobileNumber"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value);
                    clearFieldError('mobileNumber');
                  }}
                  className={fieldErrors.mobileNumber ? errorInputClass : inputClass}
                />
                {fieldErrors.mobileNumber && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.mobileNumber}</p>
                )}
              </div>

              <div data-field="whatsappNumber">
                <label htmlFor="whatsappNumber" className={labelClass}>
                  WhatsApp Number <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <input
                  id="whatsappNumber"
                  type="tel"
                  placeholder="Same as mobile or alternate"
                  value={whatsappNumber}
                  onChange={(e) => {
                    setWhatsappNumber(e.target.value);
                    clearFieldError('whatsappNumber');
                  }}
                  className={fieldErrors.whatsappNumber ? errorInputClass : inputClass}
                />
                {fieldErrors.whatsappNumber && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.whatsappNumber}</p>
                )}
              </div>
            </div>
          </section>

          {/* Section B: Educational Information */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-8">
            <div className="border-b border-neutral-100 pb-4">
              <h2 className="font-display text-lg font-semibold text-[#0A0B0F]">
                B. Educational Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Current academic enrollment used for eligibility verification.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2" data-field="collegeName">
                <label htmlFor="collegeName" className={labelClass}>
                  College / Institution Name *
                </label>
                <input
                  id="collegeName"
                  type="text"
                  placeholder="Enter full college or university name"
                  value={collegeName}
                  onChange={(e) => {
                    setCollegeName(e.target.value);
                    clearFieldError('collegeName');
                  }}
                  className={fieldErrors.collegeName ? errorInputClass : inputClass}
                />
                {fieldErrors.collegeName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.collegeName}</p>
                )}
              </div>

              <div data-field="department">
                <label htmlFor="department" className={labelClass}>
                  Department *
                </label>
                <input
                  id="department"
                  type="text"
                  placeholder="e.g., Computer Science, ECE"
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    clearFieldError('department');
                  }}
                  className={fieldErrors.department ? errorInputClass : inputClass}
                />
                {fieldErrors.department && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.department}</p>
                )}
              </div>

              <div data-field="currentYear">
                <label htmlFor="currentYear" className={labelClass}>
                  Current Year of Study *
                </label>
                <select
                  id="currentYear"
                  value={currentYear}
                  onChange={(e) => {
                    setCurrentYear(e.target.value);
                    clearFieldError('currentYear');
                  }}
                  className={fieldErrors.currentYear ? errorInputClass : inputClass}
                >
                  <option value="">Select year</option>
                  {YEARS_OF_STUDY.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                {fieldErrors.currentYear && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.currentYear}</p>
                )}
              </div>

              <div data-field="degreeCourse">
                <label htmlFor="degreeCourse" className={labelClass}>
                  Degree / Course *
                </label>
                <input
                  id="degreeCourse"
                  type="text"
                  placeholder="e.g., B.Tech, B.E., M.Sc."
                  value={degreeCourse}
                  onChange={(e) => {
                    setDegreeCourse(e.target.value);
                    clearFieldError('degreeCourse');
                  }}
                  className={fieldErrors.degreeCourse ? errorInputClass : inputClass}
                />
                {fieldErrors.degreeCourse && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.degreeCourse}</p>
                )}
              </div>

              <div data-field="collegeLocation">
                <label htmlFor="collegeLocation" className={labelClass}>
                  College Location *
                </label>
                <input
                  id="collegeLocation"
                  type="text"
                  placeholder="City, State"
                  value={collegeLocation}
                  onChange={(e) => {
                    setCollegeLocation(e.target.value);
                    clearFieldError('collegeLocation');
                  }}
                  className={fieldErrors.collegeLocation ? errorInputClass : inputClass}
                />
                {fieldErrors.collegeLocation && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.collegeLocation}</p>
                )}
              </div>

              <div className="sm:col-span-2" data-field="studentIdRoll">
                <label htmlFor="studentIdRoll" className={labelClass}>
                  Student ID / Roll Number{' '}
                  <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <input
                  id="studentIdRoll"
                  type="text"
                  placeholder="Enter institutional ID or roll number"
                  value={studentIdRoll}
                  onChange={(e) => setStudentIdRoll(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Section C: Hackathon Information */}
          <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-8">
            <div className="border-b border-neutral-100 pb-4">
              <h2 className="font-display text-lg font-semibold text-[#0A0B0F]">
                C. Hackathon Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Choose your participation format, preferred track, and project proposal.
              </p>
            </div>

            <div className="mt-6 space-y-6">
              {/* Participation Type Toggle */}
              <div data-field="participationType">
                <span className={labelClass}>Hackathon Participation Type *</span>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setParticipationType('Individual');
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        Object.keys(next).forEach((k) => {
                          if (k.startsWith('team') || k === 'memberCount') delete next[k];
                        });
                        return next;
                      });
                    }}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer ${
                      participationType === 'Individual'
                        ? 'border-[#2563EB] bg-[#2563EB]/[0.04] ring-1 ring-[#2563EB]'
                        : 'border-neutral-200 bg-white hover:border-neutral-300'
                    }`}
                  >
                    <User
                      className={`h-5 w-5 shrink-0 ${
                        participationType === 'Individual' ? 'text-[#2563EB]' : 'text-neutral-500'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#0A0B0F]">Individual</p>
                      <p className="text-xs text-neutral-500">Participate solo on your project</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setParticipationType('Team');
                      if (!teamLeaderName && fullName.trim()) {
                        setTeamLeaderName(fullName.trim());
                      }
                    }}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer ${
                      participationType === 'Team'
                        ? 'border-[#6D28D9] bg-[#6D28D9]/[0.04] ring-1 ring-[#6D28D9]'
                        : 'border-neutral-200 bg-white hover:border-neutral-300'
                    }`}
                  >
                    <Users
                      className={`h-5 w-5 shrink-0 ${
                        participationType === 'Team' ? 'text-[#6D28D9]' : 'text-neutral-500'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#0A0B0F]">Team</p>
                      <p className="text-xs text-neutral-500">
                        2 to 4 members including the leader
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className={domain === 'Other' ? '' : 'sm:col-span-2'} data-field="domain">
                  <label htmlFor="domain" className={labelClass}>
                    Preferred Domain *
                  </label>
                  <select
                    id="domain"
                    value={domain}
                    onChange={(e) => {
                      setDomain(e.target.value as HackathonDomain);
                      clearFieldError('domain');
                      clearFieldError('otherDomain');
                    }}
                    className={inputClass}
                  >
                    {HACKATHON_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {domain === 'Other' && (
                  <div data-field="otherDomain">
                    <label htmlFor="otherDomain" className={labelClass}>
                      Specify Domain *
                    </label>
                    <input
                      id="otherDomain"
                      type="text"
                      placeholder="e.g., Clean Energy, BioTech"
                      value={otherDomain}
                      onChange={(e) => {
                        setOtherDomain(e.target.value);
                        clearFieldError('otherDomain');
                      }}
                      className={fieldErrors.otherDomain ? errorInputClass : inputClass}
                    />
                    {fieldErrors.otherDomain && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.otherDomain}</p>
                    )}
                  </div>
                )}
              </div>

              <div data-field="projectIdea">
                <div className="flex items-baseline justify-between gap-4">
                  <label htmlFor="projectIdea" className={labelClass}>
                    Project Idea / Problem Statement *
                  </label>
                  <span className="font-mono text-xs text-neutral-400 tabular-nums">
                    {projectIdea.length}/2000
                  </span>
                </div>
                <textarea
                  id="projectIdea"
                  rows={4}
                  maxLength={2000}
                  placeholder="Briefly describe the problem you want to solve and your proposed technical approach (minimum 15 characters)."
                  value={projectIdea}
                  onChange={(e) => {
                    setProjectIdea(e.target.value);
                    clearFieldError('projectIdea');
                  }}
                  className={fieldErrors.projectIdea ? errorInputClass : inputClass}
                />
                {fieldErrors.projectIdea && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.projectIdea}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div data-field="previousExperience">
                  <span className={labelClass}>Previous Hackathon Experience *</span>
                  <div className="mt-2 inline-flex rounded-lg bg-neutral-100 p-1">
                    <button
                      type="button"
                      onClick={() => setPreviousExperience(true)}
                      className={`rounded-md px-5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                        previousExperience
                          ? 'bg-white text-[#0A0B0F] shadow-sm'
                          : 'text-neutral-600 hover:text-[#0A0B0F]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviousExperience(false)}
                      className={`rounded-md px-5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                        !previousExperience
                          ? 'bg-white text-[#0A0B0F] shadow-sm'
                          : 'text-neutral-600 hover:text-[#0A0B0F]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div data-field="technicalSkills">
                  <label htmlFor="technicalSkills" className={labelClass}>
                    Technical Skills *
                  </label>
                  <input
                    id="technicalSkills"
                    type="text"
                    placeholder="e.g., Python, Verilog, React, ROS2, ESP32"
                    value={technicalSkills}
                    onChange={(e) => {
                      setTechnicalSkills(e.target.value);
                      clearFieldError('technicalSkills');
                    }}
                    className={fieldErrors.technicalSkills ? errorInputClass : inputClass}
                  />
                  {fieldErrors.technicalSkills && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.technicalSkills}</p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Section D: Dynamic Team Information */}
          {participationType === 'Team' && (
            <section className="animate-fade-up rounded-xl border border-[#6D28D9]/25 bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0A0B0F]">
                    D. Team Information
                  </h2>
                  <p className="mt-1 text-sm text-neutral-500">
                    Include up to 4 team members total, including the team leader.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyLeaderToMember1}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Fill Member 1 from my details
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div data-field="teamName">
                  <label htmlFor="teamName" className={labelClass}>
                    Team Name *
                  </label>
                  <input
                    id="teamName"
                    type="text"
                    placeholder="Enter team name"
                    value={teamName}
                    onChange={(e) => {
                      setTeamName(e.target.value);
                      clearFieldError('teamName');
                    }}
                    className={fieldErrors.teamName ? errorInputClass : inputClass}
                  />
                  {fieldErrors.teamName && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.teamName}</p>
                  )}
                </div>

                <div data-field="teamLeaderName">
                  <label htmlFor="teamLeaderName" className={labelClass}>
                    Team Leader Name *
                  </label>
                  <input
                    id="teamLeaderName"
                    type="text"
                    placeholder="Leader full name"
                    value={teamLeaderName}
                    onChange={(e) => {
                      setTeamLeaderName(e.target.value);
                      clearFieldError('teamLeaderName');
                    }}
                    className={fieldErrors.teamLeaderName ? errorInputClass : inputClass}
                  />
                  {fieldErrors.teamLeaderName && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.teamLeaderName}</p>
                  )}
                </div>

                <div data-field="memberCount">
                  <label htmlFor="memberCount" className={labelClass}>
                    Number of Team Members *
                  </label>
                  <select
                    id="memberCount"
                    value={memberCount}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setMemberCount(Math.min(4, Math.max(2, next)));
                      clearFieldError('memberCount');
                    }}
                    className={inputClass}
                  >
                    <option value={2}>2 Members</option>
                    <option value={3}>3 Members</option>
                    <option value={4}>4 Members (Maximum)</option>
                  </select>
                </div>
              </div>

              {fieldErrors.teamMembers && (
                <p className="mt-3 text-xs text-red-600">{fieldErrors.teamMembers}</p>
              )}

              <div className="mt-6 space-y-5 divide-y divide-neutral-100">
                {Array.from({ length: memberCount }).map((_, idx) => {
                  const member = members[idx];
                  const baseKey = `teamMembers.${idx}`;
                  return (
                    <div key={idx} className={idx > 0 ? 'pt-5' : ''}>
                      <h3 className="font-display text-sm font-semibold text-[#0A0B0F]">
                        Member {idx + 1}
                        {idx === 0 && (
                          <span className="ml-2 text-xs font-normal text-[#6D28D9]">
                            · Team Leader
                          </span>
                        )}
                      </h3>
                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div data-field={`${baseKey}.fullName`}>
                          <label htmlFor={`m-${idx}-name`} className="block text-xs font-medium text-neutral-700">
                            Full Name *
                          </label>
                          <input
                            id={`m-${idx}-name`}
                            type="text"
                            placeholder="Member full name"
                            value={member.fullName}
                            onChange={(e) => updateMember(idx, 'fullName', e.target.value)}
                            className={fieldErrors[`${baseKey}.fullName`] ? errorInputClass : inputClass}
                          />
                          {fieldErrors[`${baseKey}.fullName`] && (
                            <p className="mt-1 text-xs text-red-600">
                              {fieldErrors[`${baseKey}.fullName`]}
                            </p>
                          )}
                        </div>

                        <div data-field={`${baseKey}.email`}>
                          <label htmlFor={`m-${idx}-email`} className="block text-xs font-medium text-neutral-700">
                            Email Address *
                          </label>
                          <input
                            id={`m-${idx}-email`}
                            type="email"
                            placeholder="member@university.edu"
                            value={member.email}
                            onChange={(e) => updateMember(idx, 'email', e.target.value)}
                            className={fieldErrors[`${baseKey}.email`] ? errorInputClass : inputClass}
                          />
                          {fieldErrors[`${baseKey}.email`] && (
                            <p className="mt-1 text-xs text-red-600">
                              {fieldErrors[`${baseKey}.email`]}
                            </p>
                          )}
                        </div>

                        <div data-field={`${baseKey}.department`}>
                          <label htmlFor={`m-${idx}-dept`} className="block text-xs font-medium text-neutral-700">
                            Department *
                          </label>
                          <input
                            id={`m-${idx}-dept`}
                            type="text"
                            placeholder="e.g., Electrical Engineering"
                            value={member.department}
                            onChange={(e) => updateMember(idx, 'department', e.target.value)}
                            className={fieldErrors[`${baseKey}.department`] ? errorInputClass : inputClass}
                          />
                          {fieldErrors[`${baseKey}.department`] && (
                            <p className="mt-1 text-xs text-red-600">
                              {fieldErrors[`${baseKey}.department`]}
                            </p>
                          )}
                        </div>

                        <div data-field={`${baseKey}.collegeName`}>
                          <label htmlFor={`m-${idx}-college`} className="block text-xs font-medium text-neutral-700">
                            College *
                          </label>
                          <input
                            id={`m-${idx}-college`}
                            type="text"
                            placeholder="College / Institution name"
                            value={member.collegeName}
                            onChange={(e) => updateMember(idx, 'collegeName', e.target.value)}
                            className={fieldErrors[`${baseKey}.collegeName`] ? errorInputClass : inputClass}
                          />
                          {fieldErrors[`${baseKey}.collegeName`] && (
                            <p className="mt-1 text-xs text-red-600">
                              {fieldErrors[`${baseKey}.collegeName`]}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Submit Footer */}
          <div className="flex flex-col items-start justify-between gap-4 border-t border-neutral-200 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-neutral-500 max-w-md">
              By submitting this form you confirm that all participant information is accurate and
              agree to abide by {EVENT_INFO.title} conduct guidelines.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-lg bg-[#0A0B0F] px-7 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#1E2433] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : (
                'Submit Registration'
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

function ProgressStep({ label, done }: { label: string; done: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium ${
        done ? 'text-[#0A0B0F]' : 'text-neutral-500'
      }`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
          done
            ? 'bg-[#2563EB] text-white'
            : 'border border-neutral-300 bg-white text-transparent'
        }`}
        aria-hidden="true"
      >
        <Check className="h-2.5 w-2.5" strokeWidth={3} />
      </span>
      {label}
    </span>
  );
}
