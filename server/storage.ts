import { 
  type CrawlJob, 
  type InsertCrawlJob,
  type ExtractedEmail,
  type InsertExtractedEmail,
  type DomainProgress,
  type InsertDomainProgress 
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Crawl Jobs
  createCrawlJob(job: InsertCrawlJob): Promise<CrawlJob>;
  getCrawlJob(id: string): Promise<CrawlJob | undefined>;
  updateCrawlJob(id: string, updates: Partial<CrawlJob>): Promise<CrawlJob | undefined>;
  getAllCrawlJobs(): Promise<CrawlJob[]>;

  // Extracted Emails
  createExtractedEmail(email: InsertExtractedEmail): Promise<ExtractedEmail>;
  getEmailsByJobId(jobId: string): Promise<ExtractedEmail[]>;
  deleteEmailsByJobId(jobId: string): Promise<void>;

  // Domain Progress
  createDomainProgress(progress: InsertDomainProgress): Promise<DomainProgress>;
  updateDomainProgress(id: string, updates: Partial<DomainProgress>): Promise<DomainProgress | undefined>;
  getProgressByJobId(jobId: string): Promise<DomainProgress[]>;
  deleteDomainProgressByJobId(jobId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private crawlJobs: Map<string, CrawlJob>;
  private extractedEmails: Map<string, ExtractedEmail>;
  private domainProgress: Map<string, DomainProgress>;

  constructor() {
    this.crawlJobs = new Map();
    this.extractedEmails = new Map();
    this.domainProgress = new Map();
  }

  async createCrawlJob(insertJob: InsertCrawlJob): Promise<CrawlJob> {
    const id = randomUUID();
    const job: CrawlJob = {
      ...insertJob,
      id,
      createdAt: new Date(),
      completedAt: null,
    };
    this.crawlJobs.set(id, job);
    return job;
  }

  async getCrawlJob(id: string): Promise<CrawlJob | undefined> {
    return this.crawlJobs.get(id);
  }

  async updateCrawlJob(id: string, updates: Partial<CrawlJob>): Promise<CrawlJob | undefined> {
    const job = this.crawlJobs.get(id);
    if (!job) return undefined;

    const updatedJob = { ...job, ...updates };
    this.crawlJobs.set(id, updatedJob);
    return updatedJob;
  }

  async getAllCrawlJobs(): Promise<CrawlJob[]> {
    return Array.from(this.crawlJobs.values()).sort((a, b) => 
      b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async createExtractedEmail(insertEmail: InsertExtractedEmail): Promise<ExtractedEmail> {
    const id = randomUUID();
    const email: ExtractedEmail = {
      ...insertEmail,
      id,
      extractedAt: new Date(),
    };
    this.extractedEmails.set(id, email);
    return email;
  }

  async getEmailsByJobId(jobId: string): Promise<ExtractedEmail[]> {
    return Array.from(this.extractedEmails.values())
      .filter(email => email.jobId === jobId)
      .sort((a, b) => b.extractedAt.getTime() - a.extractedAt.getTime());
  }

  async deleteEmailsByJobId(jobId: string): Promise<void> {
    for (const [id, email] of this.extractedEmails.entries()) {
      if (email.jobId === jobId) {
        this.extractedEmails.delete(id);
      }
    }
  }

  async createDomainProgress(insertProgress: InsertDomainProgress): Promise<DomainProgress> {
    const id = randomUUID();
    const progress: DomainProgress = {
      ...insertProgress,
      id,
      completedAt: null,
    };
    this.domainProgress.set(id, progress);
    return progress;
  }

  async updateDomainProgress(id: string, updates: Partial<DomainProgress>): Promise<DomainProgress | undefined> {
    const progress = this.domainProgress.get(id);
    if (!progress) return undefined;

    const updatedProgress = { ...progress, ...updates };
    this.domainProgress.set(id, updatedProgress);
    return updatedProgress;
  }

  async getProgressByJobId(jobId: string): Promise<DomainProgress[]> {
    return Array.from(this.domainProgress.values())
      .filter(progress => progress.jobId === jobId);
  }

  async deleteDomainProgressByJobId(jobId: string): Promise<void> {
    for (const [id, progress] of this.domainProgress.entries()) {
      if (progress.jobId === jobId) {
        this.domainProgress.delete(id);
      }
    }
  }
}

export const storage = new MemStorage();
