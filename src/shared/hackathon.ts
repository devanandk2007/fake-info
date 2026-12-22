import { z } from 'zod';

export const EVENT_INFO = {
  brandName: 'ApexHack',
  title: 'ApexHack 2026',
  edition: 'Annual Inter-Collegiate Engineering Hackathon',
  tagline: 'Thirty-six hours to engineer practical prototypes across software, silicon, robotics, and connected hardware.',
  eventDate: 'February 19 – 21, 2027',
  registrationDeadline: 'February 10, 2027 · 11:59 PM IST',
  venue: 'Innovation Auditorium & Engineering Block C',
  campus: 'National Institute of Technology Campus',
  maxTeamSize: 4,
  minTeamSize: 2,
  contactEmail: 'registrations@apexhack2026.edu',
} as const;

export const HACKATHON_DOMAINS = [
  'Artificial Intelligence & Machine Learning',
  'VLSI & Chip Design',
  'Internet of Things (IoT)',
  'Robotics & Automation',
  'Web Development',
  'App Development',
  'Cybersecurity',
  'Other',
] as const;

export type HackathonDomain = (typeof HACKATHON_DOMAINS)[number];

export const PARTICIPATION_TYPES = ['Individual', 'Team'] as const;
export type ParticipationType = (typeof PARTICIPATION_TYPES)[number];

export const REGISTRATION_STATUSES = ['Pending', 'Approved', 'Rejected'] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const YEARS_OF_STUDY = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year / Dual Degree',
  'Postgraduate',
] as const;

export const GENDER_OPTIONS = [
  'Prefer not to say',
  'Female',
  'Male',
  'Non-binary',
  'Self-describe',
] as const;

export const teamMemberInputSchema = z.object({
  memberNumber: z.number().int().min(1).max(4),
  fullName: z.string().trim().min(2, 'Member name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address for this member').max(160),
  department: z.string().trim().min(2, 'Department is required').max(120),
  collegeName: z.string().trim().min(2, 'College name is required').max(160),
});

export const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{7,15}$/;

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!phoneRegex.test(trimmed)) return false;
  const digits = normalizePhoneDigits(trimmed);
  return digits.length >= 10 && digits.length <= 15;
}

export const registrationSubmissionSchema = z
  .object({
    // Personal Information
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    dateOfBirth: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date of birth')
      .refine((val) => {
        const d = new Date(val + 'T00:00:00Z');
        if (Number.isNaN(d.getTime())) return false;
        const year = d.getUTCFullYear();
        return year >= 1970 && year <= new Date().getUTCFullYear() - 14;
      }, 'Participant must be at least 14 years old'),
    gender: z.string().trim().max(40).optional().or(z.literal('')),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
    mobileNumber: z
      .string()
      .trim()
      .refine(isValidPhone, 'Enter a valid 10–15 digit mobile number'),
    whatsappNumber: z
      .string()
      .trim()
      .optional()
      .or(z.literal(''))
      .refine((v) => !v || isValidPhone(v), 'Enter a valid WhatsApp number or leave blank'),

    // Educational Information
    collegeName: z.string().trim().min(2, 'College / Institution name is required').max(180),
    department: z.string().trim().min(2, 'Department is required').max(120),
    currentYear: z.string().trim().min(2, 'Select current year of study').max(60),
    degreeCourse: z.string().trim().min(2, 'Degree / Course is required').max(120),
    collegeLocation: z.string().trim().min(2, 'College location is required').max(140),
    studentIdRoll: z.string().trim().max(80).optional().or(z.literal('')),

    // Hackathon Information
    participationType: z.enum(PARTICIPATION_TYPES),
    domain: z.enum(HACKATHON_DOMAINS),
    otherDomain: z.string().trim().max(120).optional().or(z.literal('')),
    projectIdea: z
      .string()
      .trim()
      .min(15, 'Provide a brief project idea or problem statement (at least 15 characters)')
      .max(2000),
    previousExperience: z.boolean(),
    technicalSkills: z
      .string()
      .trim()
      .min(2, 'List at least one technical skill')
      .max(500),

    // Team Information (conditionally required)
    teamName: z.string().trim().max(120).optional().or(z.literal('')),
    teamLeaderName: z.string().trim().max(120).optional().or(z.literal('')),
    memberCount: z.number().int().min(1).max(4).optional(),
    teamMembers: z.array(teamMemberInputSchema).max(4).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.domain === 'Other' && (!data.otherDomain || data.otherDomain.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['otherDomain'],
        message: 'Specify your preferred domain',
      });
    }

    if (data.participationType === 'Team') {
      if (!data.teamName || data.teamName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['teamName'],
          message: 'Team name is required for team registrations',
        });
      }
      if (!data.teamLeaderName || data.teamLeaderName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['teamLeaderName'],
          message: 'Team leader name is required',
        });
      }
      const count = data.memberCount ?? 0;
      if (count < 2 || count > 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['memberCount'],
          message: 'Teams must have between 2 and 4 members (including the leader)',
        });
      }
      const members = data.teamMembers ?? [];
      if (members.length !== count) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['teamMembers'],
          message: `Please provide details for all ${count} team members`,
        });
      }
      const seenEmails = new Set<string>();
      members.forEach((member, idx) => {
        const lower = member.email.toLowerCase();
        if (seenEmails.has(lower)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['teamMembers', idx, 'email'],
            message: 'Duplicate email within the same team',
          });
        }
        seenEmails.add(lower);
      });
    }
  });

export type RegistrationSubmissionInput = z.infer<typeof registrationSubmissionSchema>;

export interface TeamMemberRecord {
  id: number;
  memberNumber: number;
  fullName: string;
  email: string;
  department: string;
  collegeName: string;
  isLeader: boolean;
}

export interface FullRegistrationRecord {
  id: number;
  registrationId: string;
  participationType: ParticipationType;
  domain: string;
  otherDomain: string | null;
  projectIdea: string;
  previousExperience: boolean;
  technicalSkills: string;
  status: RegistrationStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  participant: {
    id: number;
    fullName: string;
    dateOfBirth: string;
    gender: string | null;
    email: string;
    mobileNumber: string;
    whatsappNumber: string | null;
    collegeName: string;
    department: string;
    currentYear: string;
    degreeCourse: string;
    collegeLocation: string;
    studentIdRoll: string | null;
  };
  team: {
    id: number;
    teamName: string;
    leaderName: string;
    memberCount: number;
    members: TeamMemberRecord[];
  } | null;
}

export interface DashboardStats {
  totalRegistrations: number;
  individualCount: number;
  teamCount: number;
  totalColleges: number;
  totalParticipantsIncludingMembers: number;
  statusBreakdown: Record<RegistrationStatus, number>;
  domainBreakdown: Array<{ domain: string; count: number; percentage: number }>;
  colleges: string[];
  departments: string[];
  years: string[];
}

export interface AdminUserRecord {
  id: number;
  email: string;
  displayName: string | null;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminFilters {
  search: string;
  participationType: 'All' | ParticipationType;
  domain: string;
  department: string;
  year: string;
  status: 'All' | RegistrationStatus;
}

export function generateRegistrationId(randomBytesHex: string, year = 2026): string {
  const token = randomBytesHex.replace(/[^a-fA-F0-9]/g, '').toUpperCase().slice(0, 6).padEnd(6, '0');
  return `APX-${year}-${token}`;
}

export function computeDashboardStats(records: FullRegistrationRecord[]): DashboardStats {
  const collegeSet = new Set<string>();
  const departmentSet = new Set<string>();
  const yearSet = new Set<string>();
  const domainMap = new Map<string, number>();

  for (const d of HACKATHON_DOMAINS) {
    domainMap.set(d, 0);
  }

  let individualCount = 0;
  let teamCount = 0;
  let totalParticipantsIncludingMembers = 0;
  const statusBreakdown: Record<RegistrationStatus, number> = {
    Pending: 0,
    Approved: 0,
    Rejected: 0,
  };

  for (const rec of records) {
    if (rec.participationType === 'Team') {
      teamCount += 1;
      totalParticipantsIncludingMembers += rec.team?.members.length || rec.team?.memberCount || 1;
      for (const m of rec.team?.members ?? []) {
        if (m.collegeName.trim()) collegeSet.add(m.collegeName.trim().toLowerCase());
        if (m.department.trim()) departmentSet.add(m.department.trim());
      }
    } else {
      individualCount += 1;
      totalParticipantsIncludingMembers += 1;
    }

    if (rec.participant.collegeName.trim()) {
      collegeSet.add(rec.participant.collegeName.trim().toLowerCase());
    }
    if (rec.participant.department.trim()) {
      departmentSet.add(rec.participant.department.trim());
    }
    if (rec.participant.currentYear.trim()) {
      yearSet.add(rec.participant.currentYear.trim());
    }

    const status = rec.status in statusBreakdown ? rec.status : 'Pending';
    statusBreakdown[status] += 1;

    const domainKey = rec.domain || 'Other';
    domainMap.set(domainKey, (domainMap.get(domainKey) ?? 0) + 1);
  }

  const totalRegistrations = records.length;
  const domainBreakdown = Array.from(domainMap.entries())
    .map(([domain, count]) => ({
      domain,
      count,
      percentage: totalRegistrations > 0 ? Math.round((count / totalRegistrations) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));

  const prettyColleges = Array.from(
    new Set(records.map((r) => r.participant.collegeName.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  return {
    totalRegistrations,
    individualCount,
    teamCount,
    totalColleges: collegeSet.size,
    totalParticipantsIncludingMembers,
    statusBreakdown,
    domainBreakdown,
    colleges: prettyColleges,
    departments: Array.from(departmentSet).sort((a, b) => a.localeCompare(b)),
    years: Array.from(yearSet).sort((a, b) => a.localeCompare(b)),
  };
}

export function filterRegistrations(
  records: FullRegistrationRecord[],
  filters: AdminFilters
): FullRegistrationRecord[] {
  const q = filters.search.trim().toLowerCase();
  return records.filter((rec) => {
    if (filters.participationType !== 'All' && rec.participationType !== filters.participationType) {
      return false;
    }
    if (filters.status !== 'All' && rec.status !== filters.status) {
      return false;
    }
    if (filters.domain !== 'All' && rec.domain !== filters.domain) {
      return false;
    }
    if (filters.year !== 'All' && rec.participant.currentYear !== filters.year) {
      return false;
    }
    if (filters.department !== 'All') {
      const targetDept = filters.department.toLowerCase();
      const leadMatch = rec.participant.department.toLowerCase() === targetDept;
      const memberMatch =
        rec.team?.members.some((m) => m.department.toLowerCase() === targetDept) ?? false;
      if (!leadMatch && !memberMatch) return false;
    }
    if (q) {
      const haystack = [
        rec.registrationId,
        rec.participant.fullName,
        rec.participant.email,
        rec.participant.collegeName,
        rec.participant.department,
        rec.domain,
        rec.team?.teamName ?? '',
        rec.team?.leaderName ?? '',
        ...(rec.team?.members.flatMap((m) => [m.fullName, m.email, m.collegeName]) ?? []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value == null ? '' : String(value);
  // Mitigate spreadsheet formula injection when opened in Excel/Sheets
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function serializeRegistrationsToCsv(records: FullRegistrationRecord[]): string {
  const headers = [
    'Registration ID',
    'Status',
    'Participation Type',
    'Full Name',
    'Email',
    'Mobile Number',
    'WhatsApp Number',
    'Date of Birth',
    'Gender',
    'College / Institution',
    'Department',
    'Current Year',
    'Degree / Course',
    'College Location',
    'Student ID / Roll No',
    'Preferred Domain',
    'Other Domain',
    'Previous Experience',
    'Technical Skills',
    'Project Idea',
    'Team Name',
    'Team Leader Name',
    'Member Count',
    'Team Members',
    'Admin Notes',
    'Submitted At',
  ];

  const rows = records.map((rec) => {
    const membersSummary = rec.team
      ? rec.team.members
          .map((m) => `#${m.memberNumber} ${m.fullName} (${m.email}, ${m.department}, ${m.collegeName})`)
          .join(' | ')
      : '';
    return [
      rec.registrationId,
      rec.status,
      rec.participationType,
      rec.participant.fullName,
      rec.participant.email,
      rec.participant.mobileNumber,
      rec.participant.whatsappNumber ?? '',
      rec.participant.dateOfBirth,
      rec.participant.gender ?? '',
      rec.participant.collegeName,
      rec.participant.department,
      rec.participant.currentYear,
      rec.participant.degreeCourse,
      rec.participant.collegeLocation,
      rec.participant.studentIdRoll ?? '',
      rec.domain,
      rec.otherDomain ?? '',
      rec.previousExperience ? 'Yes' : 'No',
      rec.technicalSkills,
      rec.projectIdea,
      rec.team?.teamName ?? '',
      rec.team?.leaderName ?? '',
      rec.team?.memberCount ?? '',
      membersSummary,
      rec.adminNotes ?? '',
      rec.createdAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function buildPrintableConfirmationText(rec: FullRegistrationRecord): string {
  const lines: string[] = [
    `${EVENT_INFO.title} — Registration Confirmation`,
    '================================================',
    `Registration ID : ${rec.registrationId}`,
    `Status          : ${rec.status}`,
    `Submitted At    : ${new Date(rec.createdAt).toLocaleString()}`,
    `Event Date      : ${EVENT_INFO.eventDate}`,
    `Venue           : ${EVENT_INFO.venue}, ${EVENT_INFO.campus}`,
    '',
    'PARTICIPANT DETAILS',
    '-------------------',
    `Full Name       : ${rec.participant.fullName}`,
    `Email           : ${rec.participant.email}`,
    `Mobile Number   : ${rec.participant.mobileNumber}`,
    `WhatsApp Number : ${rec.participant.whatsappNumber || '—'}`,
    `Date of Birth   : ${rec.participant.dateOfBirth}`,
    `Gender          : ${rec.participant.gender || '—'}`,
    `College         : ${rec.participant.collegeName}`,
    `Department      : ${rec.participant.department}`,
    `Year of Study   : ${rec.participant.currentYear}`,
    `Degree / Course : ${rec.participant.degreeCourse}`,
    `Location        : ${rec.participant.collegeLocation}`,
    `Student ID      : ${rec.participant.studentIdRoll || '—'}`,
    '',
    'HACKATHON DETAILS',
    '-----------------',
    `Type            : ${rec.participationType}`,
    `Domain          : ${rec.domain}${rec.otherDomain ? ` (${rec.otherDomain})` : ''}`,
    `Prev Experience : ${rec.previousExperience ? 'Yes' : 'No'}`,
    `Technical Skills: ${rec.technicalSkills}`,
    `Project Idea    : ${rec.projectIdea}`,
  ];

  if (rec.team) {
    lines.push(
      '',
      'TEAM INFORMATION',
      '----------------',
      `Team Name       : ${rec.team.teamName}`,
      `Team Leader     : ${rec.team.leaderName}`,
      `Members (${rec.team.memberCount})`
    );
    for (const m of rec.team.members) {
      lines.push(
        `  ${m.memberNumber}. ${m.fullName}${m.isLeader ? ' (Leader)' : ''} — ${m.email} | ${m.department} | ${m.collegeName}`
      );
    }
  }

  return lines.join('\n');
}
