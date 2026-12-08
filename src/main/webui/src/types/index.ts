// Types partagés de l'application

export type UserRole = 'ADMIN' | 'DIVE_DIRECTOR' | 'DIVER';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  phone?: string;
  licenseNumber?: string;
  club?: string;
  role: UserRole;
  roles: UserRole[];
  notifOnRegistration?: boolean;
  notifOnApproved?: boolean;
  notifOnCancelled?: boolean;
  notifOnMovedToWaitlist?: boolean;
  notifOnDpRegistration?: boolean;
  notifOnCreatorRegistration?: boolean;
  notifOnSafetyReminder?: boolean;
  dpOrganizerEmailTemplate?: string;
}

export interface LoginResponse {
  token: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  userId: number;
  roles?: UserRole[];
  phone?: string;
  licenseNumber?: string;
  club?: string;
}

export interface CreateUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  phone?: string;
  licenseNumber?: string;
  club?: string;
  roles: UserRole[];
}

export interface UpdateUserAdminRequest {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  licenseNumber?: string;
  club?: string;
  password?: string;
}

export interface UserSearchResult {
  id: number;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone?: string;
  licenseNumber?: string;
}

export interface SlotDiver {
  id: number;
  firstName: string;
  lastName: string;
  level: string;
  email?: string;
  phone?: string;
  isDirector: boolean;
  aptitudes?: string;
  fonction?: string;
  licenseNumber?: string;
  userId?: number;
  medicalCertDate?: string;
  comment?: string;
  club?: string;
}

export interface SlotDiverRequest {
  firstName: string;
  lastName: string;
  level: string;
  email?: string;
  phone?: string;
  isDirector: boolean;
  aptitudes?: string;
  fonction?: string;
  licenseNumber?: string;
  club?: string;
}

export interface DiveSlot {
  id: number;
  slotDate: string;       // YYYY-MM-DD
  startTime: string;      // HH:mm
  endTime: string;        // HH:mm
  diverCount: number;
  title: string | null;
  notes: string | null;
  slotType: string | null;
  club: string | null;
  createdById: number;
  createdByName: string;
  divers: SlotDiver[];
  registrationOpen: boolean;
  registrationOpensAt: string | null; // ISO datetime or null
  waitingListCount?: number;
  requiresAttachments: boolean;
  hasSafetySheets: boolean;
}

export interface CreatorContact {
  email: string | null;
  phone: string | null;
}

export interface SlotRequest {
  slotDate: string;
  startTime: string;
  endTime: string;
  diverCount: number;
  title?: string;
  notes?: string;
  slotType?: string;
  club?: string;
  // Récurrence
  recurring?: boolean;
  recurringDays?: number[];   // 1=Lun … 7=Dim (ISO)
  recurringUntil?: string;    // YYYY-MM-DD
  // Création pour le compte d'un autre DP (ADMIN uniquement)
  createdByUserId?: number;
}

export interface BatchSlotResponse {
  slots: DiveSlot[];
  created: number;
  skipped: number;
}

export interface AppConfig {
  maxDivers: number;
  slotMinHours: number;
  slotMaxHours: number;
  slotResolutionMinutes: number;
  siteName: string;
  slotTypes: string[];
  clubs: string[];
  levels: string[];
  diverLevels: string[];
  dpLevels: string[];
  preparedLevels: string[];
  aptitudes: string[];
  fonctions?: string[];
  publicAccess: boolean;
  selfRegistration: boolean;
  bookingOpenHour: number;
  bookingCloseHour: number;
  restrictedSlotTypes: string[];
  restrictedClubs: string[];
  restrictedAllowedEmails: string[];
  exclusiveSlotTypes: string[];
  defaultSlotHours: number;
  notificationBookingEmail: string;
  maxRecurringMonths: number;
  notifRegistrationEnabled: boolean;
  notifApprovedEnabled: boolean;
  notifCancelledEnabled: boolean;
  notifMovedToWlEnabled: boolean;
  notifDpNewRegEnabled: boolean;
  notifSafetyReminderEnabled: boolean;
  safetyReminderDelayDays: number;
  safetyReminderEmailBody: string;
  safetyReminderActivationDate?: string;
  maintenanceMode: boolean;
  reportEmailEnabled: boolean;
  reportEmailPeriodDays: number;
  reportEmailRecipients: string;
  reportEmailLastSent: string;
  defaultOrganizerMailTemplate?: string;
  safetySheetNotificationEmails: string;
  safetySheetViewerEmails: string;
  announcementShowOnLogin: boolean;
  announcementShowAfterLogin: boolean;
  announcementMessage: string;
}

// Logs
export interface LogInfo {
  id: string;
  label: string;
  available: boolean;
  sizeBytes: number;
  info: string;
}

// Backup / Import
export interface ImportResult {
  success: boolean;
  message: string;
  configRestored: number;
  usersRestored: number;
  slotsRestored: number;
  diversRestored: number;
  palanqueesRestored: number;
  waitingListRestored: number;
  slotDivesRestored?: number;
}

export interface AttachmentsImportResult {
  success: boolean;
  message: string;
  sheetsRestored: number;
  sheetsSkipped: number;
}

// CSV import/export
export interface CsvImportResult {
  imported: number;
  skipped: number;
  errors: number;
  messages: string[];
}

export interface PeriodStat {
  label: string;
  slots: number;
  divers: number;
}

export interface GroupStat {
  label: string;
  slots: number;
  divers: number;
}

export interface DpPeriodStat {
  label: string;
  directions: number;
  avgDivers: number;
}

export interface DpStat {
  name: string;
  totalDirections: number;
  avgDiversPerSlot: number;
  byYear: DpPeriodStat[];
  byMonth: DpPeriodStat[];
}

export interface StatsResponse {
  byMonth: PeriodStat[];
  byYear: PeriodStat[];
  byClub: GroupStat[];
  byType: GroupStat[];
  totalSlots: number;
  totalDivers: number;
  totalClubs: number;
  avgDiversPerSlot: number;
  byDayOfWeek: PeriodStat[];
  byLevel: GroupStat[];
  byDiveDirector: DpStat[];
  totalCapacity: number;
  fillRate: number;
  bestDayDate: string;
  bestDayDivers: number;
  bestMonthLabel: string;
  bestMonthDivers: number;
  totalUniqueDays: number;
}

export interface MyStatsResponse {
  byMonth: PeriodStat[];
  byYear: PeriodStat[];
  byClub: GroupStat[];
  byType: GroupStat[];
  totalSlots: number;
  totalDivers: number;
  avgDiversPerSlot: number;
  byDayOfWeek: PeriodStat[];
  byLevel: GroupStat[];
  totalCapacity: number;
  fillRate: number;
  bestDayDate: string;
  bestDayDivers: number;
  bestMonthLabel: string;
  bestMonthDivers: number;
  totalUniqueDays: number;
}

export interface Palanquee {
  id: number;
  name: string;
  position: number;
  depth?: string;
  duration?: string;
  slotDiveId?: number | null;
  divers: SlotDiver[];
}

export interface SlotDive {
  id: number;
  slotId: number;
  diveIndex: number;
  label?: string | null;
  startTime?: string | null;  // HH:mm
  endTime?: string | null;    // HH:mm
  depth?: string | null;
  duration?: string | null;
}

export interface SlotDiveRequest {
  label?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  depth?: string | null;
  duration?: string | null;
}

// ── Sessions libres (DP sans créneau) ────────────────────────────────────────

export interface FreeDiveSession {
  id: number;
  label?: string | null;
  diveDate: string;      // YYYY-MM-DD
  startTime: string;     // HH:mm
  notes?: string | null;
  diverCount: number;
  palanqueeCount: number;  ownerId?: number | null;
  ownerName?: string | null;
  accessLevel?: 'OWNER' | 'READ' | 'WRITE';  // absent = 'OWNER' pour rétro-compat
}

export interface FreeSessionShare {
  id: number;
  sharedWithId: number;
  sharedWithName: string;
  sharedWithEmail: string;
  accessLevel: 'READ' | 'WRITE';}

export interface FreeSessionDiver {
  id: number;
  firstName: string;
  lastName: string;
  level: string;
  email?: string;
  phone?: string;
  isDirector: boolean;
  aptitudes?: string;
  fonction?: string;
  licenseNumber?: string;
  medicalCertDate?: string;
  comment?: string;
  club?: string;
}

export interface FreePalanquee {
  id: number;
  name: string;
  position: number;
  depth?: string;
  duration?: string;
  diveId?: number | null;
  divers: FreeSessionDiver[];
}

export interface FreeSessionDive {
  id: number;
  diveIndex: number;
  label?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  depth?: string | null;
  duration?: string | null;
}

// ── Fiches de sécurité ────────────────────────────────────────────────────────

export interface SafetySheetFile {
  id: number;
  originalName: string;
  contentType: string;
  fileSize: number;
  uploadedAt: string;  // ISO datetime
  uploaderName: string | null;
}

// ── Liste d'attente ──────────────────────────────────────────────────────────

/** @deprecated Utiliser config.diverLevels à la place */
export const DIVER_LEVELS = ['N1','N2','N3','N4','N5','E2','E3','E4','PE12','PE40','PE60','MF1','MF2'] as const;
/** @deprecated Utiliser config.dpLevels à la place */
export const DP_LEVELS = ['N5','E3','E4','MF1','MF2'] as const;
/** @deprecated Utiliser config.preparedLevels à la place */
export const PREPARED_LEVELS = [
  'Aucun','N1','N2','N3','N4','N5','MF1','MF2',
  'E1','E2','E3','E4','PE12','PE40','PE60',
  'PA20','PA40','PA60','PN','PNC','PB1','PB2','PV1','PV2'
] as const;

export type RegistrationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'INCOMPLETE';

export interface WaitingListEntry {
  id: number;
  slotId: number;
  firstName: string;
  lastName: string;
  email: string;
  level: string;
  numberOfDives?: number;
  lastDiveDate?: string;     // YYYY-MM-DD
  preparedLevel?: string;
  comment?: string;
  registeredAt: string;     // ISO datetime
  medicalCertDate?: string;  // YYYY-MM-DD
  licenseConfirmed?: boolean;
  club?: string;
  registrationStatus: RegistrationStatus;
  rejectionReason?: string | null;
  hasMedicalCert: boolean;
  hasLicenseQr: boolean;
}

export interface WaitingListRequest {
  firstName: string;
  lastName: string;
  email: string;
  emailConfirm: string;
  level: string;
  numberOfDives?: number;
  lastDiveDate?: string;
  preparedLevel?: string;
  comment?: string;
  medicalCertDate: string;   // YYYY-MM-DD
  licenseConfirmed: boolean;
  club?: string;
}

export interface UpdateRegistrationRequest {
  registrationOpen: boolean;
  registrationOpensAt?: string | null; // ISO datetime or null
  requiresAttachments: boolean;
}
