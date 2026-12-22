import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPrintableConfirmationText,
  computeDashboardStats,
  escapeCsvCell,
  filterRegistrations,
  generateRegistrationId,
  isValidPhone,
  registrationSubmissionSchema,
  serializeRegistrationsToCsv,
  type FullRegistrationRecord,
} from './hackathon';

const baseIndividualPayload = {
  fullName: 'Ananya Rao',
  dateOfBirth: '2004-06-15',
  gender: 'Female',
  email: 'ananya.rao@nit.edu',
  mobileNumber: '+91 9876543210',
  whatsappNumber: '9876543210',
  collegeName: 'National Institute of Technology',
  department: 'Computer Science',
  currentYear: '3rd Year',
  degreeCourse: 'B.Tech',
  collegeLocation: 'Bengaluru, Karnataka',
  studentIdRoll: 'CS23B014',
  participationType: 'Individual' as const,
  domain: 'Artificial Intelligence & Machine Learning' as const,
  otherDomain: '',
  projectIdea: 'Offline edge vision assistant for campus laboratory safety verification.',
  previousExperience: true,
  technicalSkills: 'Python, PyTorch, TypeScript',
};

test('isValidPhone accepts valid numbers and rejects malformed strings', () => {
  assert.equal(isValidPhone('+91 98765 43210'), true);
  assert.equal(isValidPhone('9876543210'), true);
  assert.equal(isValidPhone('12345'), false);
  assert.equal(isValidPhone('not-a-phone'), false);
});

test('registrationSubmissionSchema validates individual submission cleanly', () => {
  const result = registrationSubmissionSchema.safeParse(baseIndividualPayload);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.email, 'ananya.rao@nit.edu');
  }
});

test('registrationSubmissionSchema enforces Other domain detail when Other is selected', () => {
  const bad = registrationSubmissionSchema.safeParse({
    ...baseIndividualPayload,
    domain: 'Other',
    otherDomain: '',
  });
  assert.equal(bad.success, false);
});

test('registrationSubmissionSchema enforces team fields and max 4 members', () => {
  const missingTeam = registrationSubmissionSchema.safeParse({
    ...baseIndividualPayload,
    participationType: 'Team',
  });
  assert.equal(missingTeam.success, false);

  const validTeam = registrationSubmissionSchema.safeParse({
    ...baseIndividualPayload,
    participationType: 'Team',
    teamName: 'Silicon Forge',
    teamLeaderName: 'Ananya Rao',
    memberCount: 2,
    teamMembers: [
      {
        memberNumber: 1,
        fullName: 'Ananya Rao',
        email: 'ananya.rao@nit.edu',
        department: 'Computer Science',
        collegeName: 'National Institute of Technology',
      },
      {
        memberNumber: 2,
        fullName: 'Rohan Iyer',
        email: 'rohan.iyer@nit.edu',
        department: 'Electronics',
        collegeName: 'National Institute of Technology',
      },
    ],
  });
  assert.equal(validTeam.success, true);

  const dupMemberEmail = registrationSubmissionSchema.safeParse({
    ...baseIndividualPayload,
    participationType: 'Team',
    teamName: 'Silicon Forge',
    teamLeaderName: 'Ananya Rao',
    memberCount: 2,
    teamMembers: [
      {
        memberNumber: 1,
        fullName: 'Ananya Rao',
        email: 'same@nit.edu',
        department: 'CS',
        collegeName: 'NIT',
      },
      {
        memberNumber: 2,
        fullName: 'Rohan Iyer',
        email: 'same@nit.edu',
        department: 'ECE',
        collegeName: 'NIT',
      },
    ],
  });
  assert.equal(dupMemberEmail.success, false);
});

test('generateRegistrationId outputs uppercase APX-YEAR-HEX format', () => {
  const id = generateRegistrationId('a1b2c3d4', 2026);
  assert.equal(id, 'APX-2026-A1B2C3');
});

test('escapeCsvCell neutralizes formula injection and escapes quotes/commas', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('College, "Tech"'), '"College, ""Tech"""');
  assert.equal(escapeCsvCell('Normal text'), 'Normal text');
});

test('computeDashboardStats, filterRegistrations, CSV, and printable text work cohesively', () => {
  const sampleRecords: FullRegistrationRecord[] = [
    {
      id: 1,
      registrationId: 'APX-2026-111AAA',
      participationType: 'Individual',
      domain: 'Cybersecurity',
      otherDomain: null,
      projectIdea: 'Static analyzer for collegiate web apps.',
      previousExperience: false,
      technicalSkills: 'Rust, Node.js',
      status: 'Approved',
      adminNotes: null,
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
      participant: {
        id: 1,
        fullName: 'Maya Nair',
        dateOfBirth: '2005-01-12',
        gender: 'Female',
        email: 'maya@alpha.edu',
        mobileNumber: '9876500001',
        whatsappNumber: null,
        collegeName: 'Alpha Engineering College',
        department: 'Computer Science',
        currentYear: '2nd Year',
        degreeCourse: 'B.Tech',
        collegeLocation: 'Chennai',
        studentIdRoll: 'CS2401',
      },
      team: null,
    },
    {
      id: 2,
      registrationId: 'APX-2026-222BBB',
      participationType: 'Team',
      domain: 'VLSI & Chip Design',
      otherDomain: null,
      projectIdea: 'Low-power RISC-V accelerator core.',
      previousExperience: true,
      technicalSkills: 'SystemVerilog, FPGA',
      status: 'Pending',
      adminNotes: null,
      createdAt: '2026-12-21T10:00:00.000Z',
      updatedAt: '2026-12-21T10:00:00.000Z',
      participant: {
        id: 2,
        fullName: 'Karthik Menon',
        dateOfBirth: '2003-08-22',
        gender: 'Male',
        email: 'karthik@beta.edu',
        mobileNumber: '9876500002',
        whatsappNumber: '9876500002',
        collegeName: 'Beta Institute of Technology',
        department: 'Electronics',
        currentYear: '4th Year',
        degreeCourse: 'B.E.',
        collegeLocation: 'Coimbatore',
        studentIdRoll: 'EC2209',
      },
      team: {
        id: 10,
        teamName: 'GateLogic',
        leaderName: 'Karthik Menon',
        memberCount: 2,
        members: [
          {
            id: 100,
            memberNumber: 1,
            fullName: 'Karthik Menon',
            email: 'karthik@beta.edu',
            department: 'Electronics',
            collegeName: 'Beta Institute of Technology',
            isLeader: true,
          },
          {
            id: 101,
            memberNumber: 2,
            fullName: 'Priya Das',
            email: 'priya@gamma.edu',
            department: 'Electrical',
            collegeName: 'Gamma University',
            isLeader: false,
          },
        ],
      },
    },
  ];

  const stats = computeDashboardStats(sampleRecords);
  assert.equal(stats.totalRegistrations, 2);
  assert.equal(stats.individualCount, 1);
  assert.equal(stats.teamCount, 1);
  assert.equal(stats.totalColleges, 3); // Alpha, Beta, Gamma
  assert.equal(stats.totalParticipantsIncludingMembers, 3);
  assert.equal(stats.statusBreakdown.Approved, 1);
  assert.equal(stats.statusBreakdown.Pending, 1);

  const filteredByMember = filterRegistrations(sampleRecords, {
    search: 'priya@gamma.edu',
    participationType: 'All',
    domain: 'All',
    department: 'All',
    year: 'All',
    status: 'All',
  });
  assert.equal(filteredByMember.length, 1);
  assert.equal(filteredByMember[0].registrationId, 'APX-2026-222BBB');

  const csv = serializeRegistrationsToCsv(sampleRecords);
  assert.ok(csv.includes('APX-2026-111AAA'));
  assert.ok(csv.includes('GateLogic'));

  const text = buildPrintableConfirmationText(sampleRecords[1]);
  assert.ok(text.includes('Team Name       : GateLogic'));
  assert.ok(text.includes('Priya Das'));
});
