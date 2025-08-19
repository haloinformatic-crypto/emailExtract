import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { emailCrawler } from "./services/crawler";
import { insertCrawlJobSchema } from "@shared/schema";
import { z } from "zod";
import { fromError } from "zod-validation-error";

const validateDomainsSchema = z.object({
  domains: z.array(z.string().min(1)),
});

const startCrawlSchema = insertCrawlJobSchema.extend({
  domains: z.array(z.string().min(1)).max(10, "Maximum 10 domains allowed"),
  crawlDepth: z.number().min(1).max(3),
  timeout: z.number().min(30).max(120),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Validate domains endpoint
  app.post("/api/validate-domains", async (req, res) => {
    try {
      const { domains } = validateDomainsSchema.parse(req.body);
      
      const results = domains.map(domain => {
        // Basic domain validation
        const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
        const isValidFormat = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(normalizedDomain);
        
        return {
          domain: normalizedDomain,
          isValid: isValidFormat,
          error: isValidFormat ? null : "Invalid domain format",
        };
      });

      res.json({ results });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          details: fromError(error).toString() 
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Start crawl job
  app.post("/api/crawl", async (req, res) => {
    try {
      const crawlData = startCrawlSchema.parse(req.body);
      
      // Create new crawl job
      const job = await storage.createCrawlJob(crawlData);
      
      // Start crawling in background
      emailCrawler.crawlDomains({
        jobId: job.id,
        domains: crawlData.domains,
        crawlDepth: crawlData.crawlDepth,
        timeout: crawlData.timeout,
      }).catch(error => {
        console.error("Crawl job failed:", error);
        storage.updateCrawlJob(job.id, { 
          status: 'failed',
          completedAt: new Date(),
        });
      });

      res.json({ jobId: job.id });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          details: fromError(error).toString() 
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get job status and progress
  app.get("/api/crawl/:jobId", async (req, res) => {
    try {
      const jobId = req.params.jobId;
      const job = await storage.getCrawlJob(jobId);
      
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      const domainProgress = await storage.getProgressByJobId(jobId);
      const extractedEmails = await storage.getEmailsByJobId(jobId);

      res.json({
        job,
        domainProgress,
        extractedEmails,
      });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all jobs (for history)
  app.get("/api/crawl", async (req, res) => {
    try {
      const jobs = await storage.getAllCrawlJobs();
      res.json({ jobs });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Export results as CSV
  app.get("/api/crawl/:jobId/export", async (req, res) => {
    try {
      const jobId = req.params.jobId;
      const emails = await storage.getEmailsByJobId(jobId);
      
      if (emails.length === 0) {
        return res.status(404).json({ message: "No emails found for this job" });
      }

      // Generate CSV content
      const csvHeader = "Email,Domain,Page URL,Status,Found At\n";
      const csvRows = emails.map(email => {
        const escapedUrl = `"${email.pageUrl.replace(/"/g, '""')}"`;
        const foundAt = email.extractedAt.toISOString();
        return `${email.email},${email.domain},${escapedUrl},${email.status},${foundAt}`;
      }).join("\n");

      const csvContent = csvHeader + csvRows;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="emails-${jobId}.csv"`);
      res.send(csvContent);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
