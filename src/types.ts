// Domain types for CareCircle. These mirror what a future REST/GraphQL backend would return.

export type Role = 'family' | 'elder' | 'coordinator';
export type ID = string;

export type Level3 = 'Good' | 'Average' | 'Not Well';

export interface ElderProfile {
  id: ID;
  name: string;
  age: number;
  location: string;
  address: string;
  phone: string;
  careStatus: 'Stable' | 'Needs Attention' | 'Under Observation';
  bloodGroup: string;
  allergies: string[];
  conditions: string[];
  medicalNotes: string;
  hospitalPreference: string;
  hospitalPhone: string;
  hospitalAddress: string;
  insuranceProvider: string;
  insurancePolicy: string;
}

export interface FamilyMember {
  id: ID;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  location: string;
  isAccountHolder?: boolean;
}

export type Priority = 'High' | 'Medium' | 'Low';

export interface EmergencyContact {
  id: ID;
  name: string;
  relationship: string;
  phone: string;
  priority: Priority;
  isPrimary: boolean;
  notes?: string;
}

export interface Doctor {
  id: ID;
  name: string;
  speciality: string;
  clinic: string;
  phone: string;
  address: string;
  timings: string;
  isFamilyDoctor: boolean;
}

export interface Consultation {
  id: ID;
  date: string; // YYYY-MM-DD
  doctorName: string;
  reason: string;
  notes: string;
}

export type MedFood = 'Before food' | 'After food' | 'With food' | 'Any time';

export interface Medication {
  id: ID;
  name: string;
  dosage: string;
  frequency: 'Once daily' | 'Twice daily' | 'Three times daily' | 'As needed';
  times: string[]; // HH:mm
  startDate: string;
  endDate: string;
  instructions: MedFood;
  notes?: string;
}

export type DoseStatus = 'Taken' | 'Missed' | 'Pending';

/** key format: `${date}|${medId}|${time}` */
export type MedLog = Record<string, DoseStatus>;

export interface Caregiver {
  id: ID;
  name: string;
  phone: string;
  email: string;
  experienceYears: number;
  skills: string[];
  specialisation: string;
  availability: string;
  verification: 'Verified (demo)' | 'Pending';
  assignedTo: string; // elder name or ''
  rating: number;
  languages: string[];
}

export type AppointmentType =
  | 'Doctor'
  | 'Diagnostic'
  | 'Physiotherapy'
  | 'Caregiver Visit'
  | 'Follow-up';

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'Missed';

export interface Appointment {
  id: ID;
  title: string;
  type: AppointmentType;
  date: string;
  time: string;
  location: string;
  withWhom: string;
  caregiverId?: ID;
  status: AppointmentStatus;
  notes: string;
  feedbackRating?: number;
}

export interface WellbeingEntry {
  id: ID;
  date: string;
  feeling: Level3;
  mood: Level3;
  sleep: Level3;
  appetite: Level3;
  mobility: Level3;
  notes: string;
}

export type NotificationCategory =
  | 'Medication'
  | 'Appointment'
  | 'Caregiver'
  | 'Family'
  | 'Emergency'
  | 'Wellbeing';

export interface AppNotification {
  id: ID;
  category: NotificationCategory;
  title: string;
  message: string;
  time: string; // ISO
  read: boolean;
}

export interface Message {
  id: ID;
  sender: string;
  text: string;
  time: string;
}

export interface CareNote {
  id: ID;
  author: string;
  text: string;
  time: string;
  kind: 'Announcement' | 'Update' | 'Care Note';
  pinned?: boolean;
}

export interface FamilyVisit {
  id: ID;
  who: string;
  date: string;
  note: string;
}

export interface EmergencyEvent {
  id: ID;
  time: string;
  type: 'SOS Triggered' | 'Call Initiated' | 'SOS Cancelled' | 'Incident Resolved' | 'Fall Reported';
  detail: string;
  by: string;
}

export interface ServiceRequest {
  id: ID;
  family: string;
  elder: string;
  type: string;
  priority: Priority;
  status: 'Open' | 'In Progress' | 'Resolved';
  created: string;
  notes: string;
}

export interface ManagedElder {
  id: ID;
  name: string;
  age: number;
  city: string;
  family: string;
  plan: PlanId;
  status: 'Stable' | 'Needs Attention' | 'Under Observation';
  caregiverId: ID | '';
}

export type PlanId = 'essential' | 'plus' | 'premium';

export interface ChecklistItem {
  id: ID;
  label: string;
  done: boolean;
}

export interface PrivacySettings {
  shareMedicalWithCoordinator: boolean;
  shareMedicalWithCaregivers: boolean;
  shareWellbeingWithFamily: boolean;
  allowUsageAnalytics: boolean;
}

export interface AppData {
  version: number;
  elder: ElderProfile;
  family: FamilyMember[];
  emergencyContacts: EmergencyContact[];
  doctors: Doctor[];
  consultations: Consultation[];
  medications: Medication[];
  medLog: MedLog;
  caregivers: Caregiver[];
  appointments: Appointment[];
  wellbeing: WellbeingEntry[];
  notifications: AppNotification[];
  messages: Message[];
  careNotes: CareNote[];
  familyVisits: FamilyVisit[];
  emergencyLog: EmergencyEvent[];
  serviceRequests: ServiceRequest[];
  managedElders: ManagedElder[];
  checklist: ChecklistItem[];
  privacy: PrivacySettings;
  plan: PlanId;
}
