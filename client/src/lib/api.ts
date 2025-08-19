import { apiRequest } from './queryClient';

export interface ValidateDomainResult {
  domain: string;
  isValid: boolean;
  error: string | null;
}

export interface CrawlJobRequest {
  domains: string[];
  crawlDepth: number;
  timeout: number;
}

export interface CrawlJobResponse {
  jobId: string;
}

export interface JobStatus {
  job: {
    id: string;
    domains: string[];
    status: string;
    totalEmails: number;
    uniqueEmails: number;
    pagesCrawled: number;
    createdAt: string;
    completedAt: string | null;
  };
  domainProgress: Array<{
    id: string;
    domain: string;
    status: string;
    currentPage: number;
    totalPages: number;
    emailsFound: number;
    error: string | null;
  }>;
  extractedEmails: Array<{
    id: string;
    email: string;
    domain: string;
    pageUrl: string;
    status: string;
    extractedAt: string;
  }>;
}

export const api = {
  validateDomains: async (domains: string[]): Promise<{ results: ValidateDomainResult[] }> => {
    const response = await apiRequest('POST', '/api/validate-domains', { domains });
    return response.json();
  },

  startCrawl: async (data: CrawlJobRequest): Promise<CrawlJobResponse> => {
    const response = await apiRequest('POST', '/api/crawl', data);
    return response.json();
  },

  getJobStatus: async (jobId: string): Promise<JobStatus> => {
    const response = await apiRequest('GET', `/api/crawl/${jobId}`);
    return response.json();
  },

  exportResults: (jobId: string): string => {
    return `/api/crawl/${jobId}/export`;
  },
};
