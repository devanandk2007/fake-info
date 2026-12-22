import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const participants = pgTable('participants', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  dateOfBirth: text('date_of_birth').notNull(), // YYYY-MM-DD
  gender: text('gender'),
  email: text('email').notNull().unique(),
  mobileNumber: text('mobile_number').notNull(),
  whatsappNumber: text('whatsapp_number'),
  collegeName: text('college_name').notNull(),
  department: text('department').notNull(),
  currentYear: text('current_year').notNull(),
  degreeCourse: text('degree_course').notNull(),
  collegeLocation: text('college_location').notNull(),
  studentIdRoll: text('student_id_roll'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  teamName: text('team_name').notNull(),
  leaderParticipantId: integer('leader_participant_id')
    .references(() => participants.id, { onDelete: 'cascade' })
    .notNull(),
  leaderName: text('leader_name').notNull(),
  memberCount: integer('member_count').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .references(() => teams.id, { onDelete: 'cascade' })
    .notNull(),
  memberNumber: integer('member_number').notNull(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  department: text('department').notNull(),
  collegeName: text('college_name').notNull(),
  isLeader: boolean('is_leader').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const registrationRecords = pgTable('registration_records', {
  id: serial('id').primaryKey(),
  registrationId: text('registration_id').notNull().unique(),
  participantId: integer('participant_id')
    .references(() => participants.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  teamId: integer('team_id').references(() => teams.id, { onDelete: 'set null' }),
  participationType: text('participation_type').notNull(), // 'Individual' | 'Team'
  domain: text('domain').notNull(),
  otherDomain: text('other_domain'),
  projectIdea: text('project_idea').notNull(),
  previousExperience: boolean('previous_experience').default(false).notNull(),
  technicalSkills: text('technical_skills').notNull(),
  status: text('status').default('Pending').notNull(), // 'Pending' | 'Approved' | 'Rejected'
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  role: text('role').default('admin').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at'),
});

export const participantsRelations = relations(participants, ({ one, many }) => ({
  registration: one(registrationRecords, {
    fields: [participants.id],
    references: [registrationRecords.participantId],
  }),
  ledTeams: many(teams),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  leader: one(participants, {
    fields: [teams.leaderParticipantId],
    references: [participants.id],
  }),
  members: many(teamMembers),
  registrations: many(registrationRecords),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, {
    fields: [teamMembers.teamId],
    references: [teams.id],
  }),
}));

export const registrationRecordsRelations = relations(registrationRecords, ({ one }) => ({
  participant: one(participants, {
    fields: [registrationRecords.participantId],
    references: [participants.id],
  }),
  team: one(teams, {
    fields: [registrationRecords.teamId],
    references: [teams.id],
  }),
}));
