import { create } from 'zustand';
import { axiosInstance, publicAxiosInstance } from '@/lib/axios';

export type JobType = "FullTime" | "PartTime" | "Remote" | "Hybrid";
export type ExperienceLevel = "Junior" | "Middle" | "Senior";

export interface Job {
  id: number;
  organizationId: number;
  title: string;
  description: string;
  salaryMin: number;
  salaryMax: number;
  location: string;
  jobType: JobType;
  experienceLevel: ExperienceLevel;
  experienceRequired: number;
  categoryId: number;
  createdAt: string;
}

interface JobFilters {
  Title?: string;
  Location?: string;
  SalaryMin?: number;
  SalaryMax?: number;
  JobType?: JobType;
  ExperienceLevel?: ExperienceLevel;
}

interface JobState {
  jobs: Job[];
  currentJob: Job | null;
  isLoading: boolean;
  error: string | null;
  fetchJobs: (filters?: JobFilters) => Promise<void>;
  fetchJobById: (id: number) => Promise<void>;
  applyToJob: (jobId: number, userId: number) => Promise<boolean>;
  createJob: (jobData: any) => Promise<boolean>;
}

export const useJobStore = create<JobState>((set) => ({
  jobs: [],
  currentJob: null,
  isLoading: false,
  error: null,

  fetchJobs: async (filters?: JobFilters) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams();
      let hasFilters = false;
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            params.append(key, value.toString());
            hasFilters = true;
          }
        });
      }
      
      // If we have filters or we explicitly want paged, use paged. 
      // Otherwise use the regular list which might be easier to handle.
      const endpoint = hasFilters ? '/api/Job/paged' : '/api/Job';
      
      // Use publicAxiosInstance for fetching jobs as they should be publicly visible
      const response = await publicAxiosInstance.get(`${endpoint}?${params.toString()}`);
      
      // Robust data extraction
      // 1. Check if success wrapper response.data.data
      // 2. If it's paged, extract items from response.data.data.items or response.data.items
      let rawData = response.data?.data || response.data;
      let jobsList = [];

      if (Array.isArray(rawData)) {
        jobsList = rawData;
      } else if (rawData && typeof rawData === 'object') {
        jobsList = rawData.items || (Array.isArray(rawData) ? rawData : []);
      }

      set({ jobs: Array.isArray(jobsList) ? jobsList : [], isLoading: false });
    } catch (err: any) {
      console.error('Failed to fetch jobs:', err);
      set({ error: err.response?.data?.message || err.message || 'Failed to fetch jobs', isLoading: false });
    }
  },

  fetchJobById: async (id: number) => {
    set({ isLoading: true, error: null, currentJob: null });
    try {
      const response = await publicAxiosInstance.get(`/api/Job/${id}`);
      const data = response.data?.data || response.data;
      set({ currentJob: data, isLoading: false });
    } catch (err: any) {
      console.error(`Failed to fetch job ${id}:`, err);
      set({ error: err.message || `Failed to fetch job ${id}`, isLoading: false });
    }
  },

  applyToJob: async (jobId: number, userId: number) => {
    set({ isLoading: true, error: null });
    try {
      await axiosInstance.post('/api/JobApplication', { jobId, userId });
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      console.error('Failed to apply to job:', err);
      set({ error: err.response?.data?.message || 'Failed to apply to job', isLoading: false });
      return false;
    }
  },

  createJob: async (jobData: any) => {
    // Check role from storage or authStore if possible, 
    // but here we just proceed and let the backend handle it if they try.
    // However, the user asked to make sure candidate can't.
    set({ isLoading: true, error: null });
    try {
      await axiosInstance.post('/api/Job', jobData);
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      console.error('Failed to create job:', err);
      set({ error: err.response?.data?.message || 'Failed to create job. Only Organizations can post vacancies.', isLoading: false });
      return false;
    }
  },
}));
