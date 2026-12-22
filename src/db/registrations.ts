import crypto from 'node:crypto';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminUsers,
  participants,
  registrationRecords,
  teamMembers,
  teams,
} from './schema.ts';
import {
  generateRegistrationId,
  type AdminUserRecord,
  type FullRegistrationRecord,
  type ParticipationType,
  type RegistrationStatus,
  type RegistrationSubmissionInput,
} from '../shared/hackathon.ts';

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

function mapRegistrationRow(
  record: typeof registrationRecords.$inferSelect,
  participant: typeof participants.$inferSelect,
  team: typeof teams.$inferSelect | null,
  members: Array<typeof teamMembers.$inferSelect>
): FullRegistrationRecord {
  return {
    id: record.id,
    registrationId: record.registrationId,
    participationType: record.participationType as ParticipationType,
    domain: record.domain,
    otherDomain: record.otherDomain,
    projectIdea: record.projectIdea,
    previousExperience: record.previousExperience,
    technicalSkills: record.technicalSkills,
    status: record.status as RegistrationStatus,
    adminNotes: record.adminNotes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    participant: {
      id: participant.id,
      fullName: participant.fullName,
      dateOfBirth: participant.dateOfBirth,
      gender: participant.gender,
      email: participant.email,
      mobileNumber: participant.mobileNumber,
      whatsappNumber: participant.whatsappNumber,
      collegeName: participant.collegeName,
      department: participant.department,
      currentYear: participant.currentYear,
      degreeCourse: participant.degreeCourse,
      collegeLocation: participant.collegeLocation,
      studentIdRoll: participant.studentIdRoll,
    },
    team: team
      ? {
          id: team.id,
          teamName: team.teamName,
          leaderName: team.leaderName,
          memberCount: team.memberCount,
          members: members
            .sort((a, b) => a.memberNumber - b.memberNumber)
            .map((m) => ({
              id: m.id,
              memberNumber: m.memberNumber,
              fullName: m.fullName,
              email: m.email,
              department: m.department,
              collegeName: m.collegeName,
              isLeader: m.isLeader,
            })),
        }
      : null,
  };
}

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === '23505' || e.cause?.code === '23505';
}

export async function createRegistration(
  input: RegistrationSubmissionInput
): Promise<FullRegistrationRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();

  try {
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: participants.id })
        .from(participants)
        .where(eq(participants.email, normalizedEmail))
        .limit(1);

      if (existing.length > 0) {
        throw new ConflictError(
          'A registration with this email address already exists. Please use a different email or contact the organizers.'
        );
      }

      const [participant] = await tx
        .insert(participants)
        .values({
          fullName: input.fullName.trim(),
          dateOfBirth: input.dateOfBirth.trim(),
          gender: input.gender?.trim() || null,
          email: normalizedEmail,
          mobileNumber: input.mobileNumber.trim(),
          whatsappNumber: input.whatsappNumber?.trim() || null,
          collegeName: input.collegeName.trim(),
          department: input.department.trim(),
          currentYear: input.currentYear.trim(),
          degreeCourse: input.degreeCourse.trim(),
          collegeLocation: input.collegeLocation.trim(),
          studentIdRoll: input.studentIdRoll?.trim() || null,
        })
        .returning();

      let createdTeam: typeof teams.$inferSelect | null = null;
      let createdMembers: Array<typeof teamMembers.$inferSelect> = [];

      if (input.participationType === 'Team' && input.teamMembers && input.teamMembers.length > 0) {
        const leaderName = input.teamLeaderName?.trim() || input.fullName.trim();
        const [teamRow] = await tx
          .insert(teams)
          .values({
            teamName: (input.teamName || '').trim(),
            leaderParticipantId: participant.id,
            leaderName,
            memberCount: input.teamMembers.length,
          })
          .returning();

        createdTeam = teamRow;

        createdMembers = await tx
          .insert(teamMembers)
          .values(
            input.teamMembers.map((m, idx) => ({
              teamId: teamRow.id,
              memberNumber: m.memberNumber ?? idx + 1,
              fullName: m.fullName.trim(),
              email: m.email.trim().toLowerCase(),
              department: m.department.trim(),
              collegeName: m.collegeName.trim(),
              isLeader:
                idx === 0 ||
                m.email.trim().toLowerCase() === normalizedEmail ||
                m.fullName.trim().toLowerCase() === leaderName.toLowerCase(),
            }))
          )
          .returning();
      }

      const registrationId = generateRegistrationId(crypto.randomBytes(4).toString('hex'), 2026);

      const [record] = await tx
        .insert(registrationRecords)
        .values({
          registrationId,
          participantId: participant.id,
          teamId: createdTeam ? createdTeam.id : null,
          participationType: input.participationType,
          domain: input.domain,
          otherDomain: input.domain === 'Other' ? input.otherDomain?.trim() || null : null,
          projectIdea: input.projectIdea.trim(),
          previousExperience: input.previousExperience,
          technicalSkills: input.technicalSkills.trim(),
          status: 'Pending',
        })
        .returning();

      return mapRegistrationRow(record, participant, createdTeam, createdMembers);
    });
  } catch (error) {
    if (error instanceof ConflictError) throw error;
    if (isUniqueViolation(error)) {
      throw new ConflictError(
        'A registration with this email address already exists. Please try submitting with a unique email.'
      );
    }
    console.error('Failed to create registration:', error);
    throw new Error('Unable to save registration right now. Please try again shortly.', {
      cause: error,
    });
  }
}

export async function getAllRegistrations(): Promise<FullRegistrationRecord[]> {
  try {
    const records = await db
      .select()
      .from(registrationRecords)
      .orderBy(desc(registrationRecords.createdAt));

    if (records.length === 0) return [];

    const allParticipants = await db.select().from(participants);
    const allTeams = await db.select().from(teams);
    const allMembers = await db
      .select()
      .from(teamMembers)
      .orderBy(asc(teamMembers.memberNumber));

    const participantById = new Map(allParticipants.map((p) => [p.id, p]));
    const teamById = new Map(allTeams.map((t) => [t.id, t]));
    const membersByTeamId = new Map<number, Array<typeof teamMembers.$inferSelect>>();

    for (const member of allMembers) {
      const list = membersByTeamId.get(member.teamId) ?? [];
      list.push(member);
      membersByTeamId.set(member.teamId, list);
    }

    const result: FullRegistrationRecord[] = [];
    for (const rec of records) {
      const participant = participantById.get(rec.participantId);
      if (!participant) continue;
      const team = rec.teamId ? teamById.get(rec.teamId) ?? null : null;
      const members = team ? membersByTeamId.get(team.id) ?? [] : [];
      result.push(mapRegistrationRow(rec, participant, team, members));
    }
    return result;
  } catch (error) {
    console.error('Failed to fetch registrations:', error);
    throw new Error('Unable to load registration records right now.', { cause: error });
  }
}

export async function getRegistrationById(id: number): Promise<FullRegistrationRecord | null> {
  try {
    const [rec] = await db
      .select()
      .from(registrationRecords)
      .where(eq(registrationRecords.id, id))
      .limit(1);

    if (!rec) return null;

    const [participant] = await db
      .select()
      .from(participants)
      .where(eq(participants.id, rec.participantId))
      .limit(1);

    if (!participant) return null;

    let team: typeof teams.$inferSelect | null = null;
    let members: Array<typeof teamMembers.$inferSelect> = [];

    if (rec.teamId) {
      const [foundTeam] = await db
        .select()
        .from(teams)
        .where(eq(teams.id, rec.teamId))
        .limit(1);
      team = foundTeam ?? null;
      if (team) {
        members = await db
          .select()
          .from(teamMembers)
          .where(eq(teamMembers.teamId, team.id))
          .orderBy(asc(teamMembers.memberNumber));
      }
    }

    return mapRegistrationRow(rec, participant, team, members);
  } catch (error) {
    console.error('Failed to fetch registration by id:', error);
    throw new Error('Unable to load the registration record.', { cause: error });
  }
}

export async function updateRegistration(
  id: number,
  updates: { status?: RegistrationStatus; adminNotes?: string | null }
): Promise<FullRegistrationRecord> {
  try {
    const [updated] = await db
      .update(registrationRecords)
      .set({
        ...(updates.status ? { status: updates.status } : {}),
        ...(updates.adminNotes !== undefined ? { adminNotes: updates.adminNotes } : {}),
        updatedAt: new Date(),
      })
      .where(eq(registrationRecords.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundError('Registration record not found.');
    }

    const full = await getRegistrationById(updated.id);
    if (!full) {
      throw new NotFoundError('Registration record not found.');
    }
    return full;
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    console.error('Failed to update registration:', error);
    throw new Error('Unable to update the registration record.', { cause: error });
  }
}

export async function deleteRegistration(id: number): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(registrationRecords)
        .where(eq(registrationRecords.id, id))
        .limit(1);

      if (!existing) {
        throw new NotFoundError('Registration record not found.');
      }

      // Deleting the participant cascades to registration_records, teams, and team_members
      await tx.delete(participants).where(eq(participants.id, existing.participantId));
    });
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    console.error('Failed to delete registration:', error);
    throw new Error('Unable to delete the registration record.', { cause: error });
  }
}

export async function getPublicSummaryCounts(): Promise<{
  totalRegistrations: number;
  totalTeams: number;
  totalColleges: number;
}> {
  try {
    const recs = await db
      .select({
        participationType: registrationRecords.participationType,
        collegeName: participants.collegeName,
      })
      .from(registrationRecords)
      .innerJoin(participants, eq(registrationRecords.participantId, participants.id));

    const colleges = new Set<string>();
    let totalTeams = 0;
    for (const r of recs) {
      if (r.participationType === 'Team') totalTeams += 1;
      if (r.collegeName.trim()) colleges.add(r.collegeName.trim().toLowerCase());
    }

    return {
      totalRegistrations: recs.length,
      totalTeams,
      totalColleges: colleges.size,
    };
  } catch (error) {
    console.error('Failed to load public summary counts:', error);
    throw new Error('Unable to load event counts.', { cause: error });
  }
}

export async function verifyAndSyncAdmin(
  uid: string,
  email: string,
  displayName?: string
): Promise<AdminUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  try {
    const [existing] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, normalized))
      .limit(1);

    // Optional bootstrap via env var INITIAL_ADMIN_EMAIL if table has no matching row
    const envAdmin = process.env['INITIAL_ADMIN_EMAIL']?.trim().toLowerCase();
    if (!existing) {
      if (envAdmin && envAdmin === normalized) {
        const [bootstrapped] = await db
          .insert(adminUsers)
          .values({
            uid,
            email: normalized,
            displayName: displayName || null,
            role: 'super_admin',
            isActive: true,
            lastLoginAt: new Date(),
          })
          .onConflictDoUpdate({
            target: adminUsers.email,
            set: { uid, displayName: displayName || null, lastLoginAt: new Date() },
          })
          .returning();

        return {
          id: bootstrapped.id,
          email: bootstrapped.email,
          displayName: bootstrapped.displayName,
          role: bootstrapped.role,
          isActive: bootstrapped.isActive,
          lastLoginAt: bootstrapped.lastLoginAt?.toISOString() ?? null,
          createdAt: bootstrapped.createdAt.toISOString(),
        };
      }
      return null;
    }

    if (!existing.isActive) return null;

    const [synced] = await db
      .update(adminUsers)
      .set({
        uid,
        displayName: displayName || existing.displayName,
        lastLoginAt: new Date(),
      })
      .where(eq(adminUsers.id, existing.id))
      .returning();

    return {
      id: synced.id,
      email: synced.email,
      displayName: synced.displayName,
      role: synced.role,
      isActive: synced.isActive,
      lastLoginAt: synced.lastLoginAt?.toISOString() ?? null,
      createdAt: synced.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Failed to verify admin user:', error);
    throw new Error('Unable to verify administrator privileges.', { cause: error });
  }
}

export async function listAdminUsers(): Promise<AdminUserRecord[]> {
  try {
    const rows = await db.select().from(adminUsers).orderBy(asc(adminUsers.createdAt));
    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      displayName: row.displayName,
      role: row.role,
      isActive: row.isActive,
      lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to list admin users:', error);
    throw new Error('Unable to load administrator list.', { cause: error });
  }
}

export async function addAdminUser(email: string, role = 'admin'): Promise<AdminUserRecord> {
  const normalized = email.trim().toLowerCase();
  try {
    const [created] = await db
      .insert(adminUsers)
      .values({
        email: normalized,
        role,
        isActive: true,
      })
      .returning();

    return {
      id: created.id,
      email: created.email,
      displayName: created.displayName,
      role: created.role,
      isActive: created.isActive,
      lastLoginAt: created.lastLoginAt?.toISOString() ?? null,
      createdAt: created.createdAt.toISOString(),
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError('An administrator with this email address already exists.');
    }
    console.error('Failed to add admin user:', error);
    throw new Error('Unable to add administrator.', { cause: error });
  }
}

export async function removeAdminUser(id: number, requesterEmail: string): Promise<void> {
  try {
    const [target] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);

    if (!target) {
      throw new NotFoundError('Administrator account not found.');
    }
    if (target.email.toLowerCase() === requesterEmail.trim().toLowerCase()) {
      throw new ConflictError('You cannot remove your own administrator access.');
    }

    await db.delete(adminUsers).where(eq(adminUsers.id, id));
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) throw error;
    console.error('Failed to remove admin user:', error);
    throw new Error('Unable to remove administrator.', { cause: error });
  }
}
