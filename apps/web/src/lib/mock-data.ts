import { Users, BookOpen, Clock, MessageSquare } from 'lucide-react';
import type { 
  Agency, 
  Scholarship, 
  Application, 
  DashboardStats, 
  Message 
} from './types';

export const MOCK_AGENCY: Agency = {
  id: "agency_1",
  name: "Global Scholars",
  email: "contact@globalscholars.com",
  phone: "+1 234 567 8900",
  website: "https://globalscholars.com",
  description: "Helping students find the best scholarships worldwide.",
  createdAt: new Date().toISOString(),
};

export const MOCK_DASHBOARD_STATS: DashboardStats[] = [
  { label: 'Total Applicants', value: 142, icon: Users, trend: '+12 this week' },
  { label: 'Active Scholarships', value: 8, icon: BookOpen, trend: '2 closing soon' },
  { label: 'Pending Reviews', value: 23, icon: Clock, trend: '3 urgent' },
  { label: 'Unread Messages', value: 5, icon: MessageSquare },
];

export const MOCK_SCHOLARSHIPS: Scholarship[] = [
  { id: "1", title: "DAAD 2025", description: "Scholarship for postgraduate studies in Germany.", country: "Germany", fieldOfStudy: "Engineering", degreeLevel: "Master", amount: 1200, currency: "EUR", deadline: "2025-08-15", applicant_count: 34, max_applicant: 50, status: "active", created_at: new Date().toISOString() },
  { id: "2", title: "Erasmus Mundus", description: "Joint master degrees across Europe.", country: "Europe", fieldOfStudy: "Any", degreeLevel: "Master", amount: 1400, currency: "EUR", deadline: "2025-10-01", applicant_count: 18, max_applicant: 30, status: "active", created_at: new Date().toISOString() },
  { id: "3", title: "Fulbright", description: "Study or research in the USA.", country: "USA", fieldOfStudy: "Social Sci", degreeLevel: "Any", amount: 2000, currency: "USD", deadline: "2025-07-30", applicant_count: 12, max_applicant: 20, status: "active", created_at: new Date().toISOString() },
  { id: "4", title: "Chevening 2024", description: "UK government's global scholarship programme.", country: "UK", fieldOfStudy: "Any", degreeLevel: "Master", amount: 0, currency: "GBP", deadline: "2024-11-01", applicant_count: 50, max_applicant: 50, status: "closed", created_at: new Date().toISOString() },
  { id: "5", title: "MEXT Japan", description: "Japanese government scholarship.", country: "Japan", fieldOfStudy: "Science", degreeLevel: "Bachelor", amount: 900, currency: "USD", deadline: "2025-09-20", applicant_count: 5, max_applicant: 15, status: "active", created_at: new Date().toISOString() },
];

export const MOCK_APPLICATIONS: Application[] = [
  { id: "a1", studentId: "s1", studentName: "Rahim Ahmed", scholarshipId: "1", scholarshipTitle: "DAAD 2025", status: "under_review", date: "2025-05-12T10:00:00Z", hasDocuments: true },
  { id: "a2", studentId: "s2", studentName: "Priya Sen", scholarshipId: "2", scholarshipTitle: "Erasmus Mundus", status: "accepted", date: "2025-05-10T14:30:00Z", hasDocuments: true },
  { id: "a3", studentId: "s3", studentName: "Tanvir Hossain", scholarshipId: "3", scholarshipTitle: "Fulbright", status: "applied", date: "2025-05-09T09:15:00Z", hasDocuments: false },
  { id: "a4", studentId: "s4", studentName: "Nadia Islam", scholarshipId: "4", scholarshipTitle: "Chevening", status: "rejected", date: "2025-05-07T16:45:00Z", hasDocuments: true },
  { id: "a5", studentId: "s5", studentName: "Omar Faruq", scholarshipId: "1", scholarshipTitle: "DAAD 2025", status: "applied", date: "2025-05-05T11:20:00Z", hasDocuments: true },
  { id: "a6", studentId: "s6", studentName: "Anika Sharma", scholarshipId: "5", scholarshipTitle: "MEXT Japan", status: "under_review", date: "2025-05-03T13:00:00Z", hasDocuments: false },
];

export const MOCK_MESSAGES: Message[] = [
  { id: "m1", senderId: "s1", senderName: "Rahim Ahmed", receiverId: "agency_1", content: "Hello, I wanted to ask about the DAAD language requirements.", timestamp: "2025-05-16T08:30:00Z", isRead: false },
  { id: "m2", senderId: "s2", senderName: "Priya Sen", receiverId: "agency_1", content: "Thank you for the acceptance! I am submitting my final documents.", timestamp: "2025-05-15T10:15:00Z", isRead: true },
  { id: "m3", senderId: "s3", senderName: "Tanvir Hossain", receiverId: "agency_1", content: "Can I update my reference letters?", timestamp: "2025-05-14T14:45:00Z", isRead: false },
];
