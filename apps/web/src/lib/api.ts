import { 
  MOCK_AGENCY, 
  MOCK_DASHBOARD_STATS, 
  MOCK_SCHOLARSHIPS, 
  MOCK_APPLICATIONS, 
  MOCK_MESSAGES 
} from './mock-data';
import type { ApplicationStatus, ScholarshipCreatePayload } from './types';

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function fetchAgencyProfile() {
  try {
    await delay(300);
    return MOCK_AGENCY;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/profile`);
    if (!response.ok) throw new Error('Failed to fetch agency profile');
    return await response.json();
    */
  } catch (error) {
    console.error("Error fetching agency profile:", error);
    throw error;
  }
}

export async function fetchDashboardStats() {
  try {
    await delay(300);
    return MOCK_DASHBOARD_STATS;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/stats`);
    if (!response.ok) throw new Error('Failed to fetch dashboard stats');
    return await response.json();
    */
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    throw error;
  }
}

export async function fetchScholarships() {
  try {
    await delay(300);
    return MOCK_SCHOLARSHIPS;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/scholarships`);
    if (!response.ok) throw new Error('Failed to fetch scholarships');
    return await response.json();
    */
  } catch (error) {
    console.error("Error fetching scholarships:", error);
    throw error;
  }
}

export async function createScholarship(payload: ScholarshipCreatePayload) {
  try {
    await delay(300);
    // Phase 1: simulate creation
    return { id: "new_id_" + Date.now(), ...payload, applicant_count: 0, created_at: new Date().toISOString() };
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/scholarships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Failed to create scholarship');
    return await response.json();
    */
  } catch (error) {
    console.error("Error creating scholarship:", error);
    throw error;
  }
}

export async function deleteScholarship(id: string) {
  try {
    await delay(300);
    return true;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/scholarships/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete scholarship');
    return true;
    */
  } catch (error) {
    console.error("Error deleting scholarship:", error);
    throw error;
  }
}

export async function fetchApplications() {
  try {
    await delay(300);
    return MOCK_APPLICATIONS;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/applications`);
    if (!response.ok) throw new Error('Failed to fetch applications');
    return await response.json();
    */
  } catch (error) {
    console.error("Error fetching applications:", error);
    throw error;
  }
}

export async function updateApplicationStatus(id: string, status: ApplicationStatus) {
  try {
    await delay(300);
    return true;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/applications/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) throw new Error('Failed to update application status');
    return true;
    */
  } catch (error) {
    console.error("Error updating application status:", error);
    throw error;
  }
}

export async function fetchMessages() {
  try {
    await delay(300);
    return MOCK_MESSAGES;
    /* Phase 2:
    const response = await fetch(`${import.meta.env.VITE_API_URL}/agency/messages`);
    if (!response.ok) throw new Error('Failed to fetch messages');
    return await response.json();
    */
  } catch (error) {
    console.error("Error fetching messages:", error);
    throw error;
  }
}
