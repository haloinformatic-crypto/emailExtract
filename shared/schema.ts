import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const crawlJobs = pgTable("crawl_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  domains: text("domains").array().notNull(),
  crawlDepth: integer("crawl_depth").notNull().default(2),
  timeout: integer("timeout").notNull().default(60),
  status: text("status").notNull().default("pending"), // pending, running, completed, failed
  totalEmails: integer("total_emails").notNull().default(0),
  uniqueEmails: integer("unique_emails").notNull().default(0),
  pagesCrawled: integer("pages_crawled").notNull().default(0),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  completedAt: timestamp("completed_at"),
});

export const extractedEmails = pgTable("extracted_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => crawlJobs.id),
  email: text("email").notNull(),
  domain: text("domain").notNull(),
  pageUrl: text("page_url").notNull(),
  status: text("status").notNull().default("valid"), // valid, invalid, unverified
  extractedAt: timestamp("extracted_at").notNull().default(sql`now()`),
});

export const domainProgress = pgTable("domain_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => crawlJobs.id),
  domain: text("domain").notNull(),
  status: text("status").notNull().default("waiting"), // waiting, crawling, completed, failed
  currentPage: integer("current_page").notNull().default(0),
  totalPages: integer("total_pages").notNull().default(0),
  emailsFound: integer("emails_found").notNull().default(0),
  error: text("error"),
  completedAt: timestamp("completed_at"),
});

export const insertCrawlJobSchema = createInsertSchema(crawlJobs).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertExtractedEmailSchema = createInsertSchema(extractedEmails).omit({
  id: true,
  extractedAt: true,
});

export const insertDomainProgressSchema = createInsertSchema(domainProgress).omit({
  id: true,
});

export type InsertCrawlJob = z.infer<typeof insertCrawlJobSchema>;
export type CrawlJob = typeof crawlJobs.$inferSelect;
export type InsertExtractedEmail = z.infer<typeof insertExtractedEmailSchema>;
export type ExtractedEmail = typeof extractedEmails.$inferSelect;
export type InsertDomainProgress = z.infer<typeof insertDomainProgressSchema>;
export type DomainProgress = typeof domainProgress.$inferSelect;
