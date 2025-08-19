import puppeteer from 'puppeteer';
import { storage } from '../storage';
import { type InsertExtractedEmail } from '@shared/schema';

interface CrawlOptions {
  jobId: string;
  domains: string[];
  crawlDepth: number;
  timeout: number;
}

interface CrawlResult {
  domain: string;
  emails: string[];
  pageUrls: string[];
  error?: string;
}

export class EmailCrawler {
  private browser: puppeteer.Browser | null = null;

  async initialize(): Promise<void> {
    this.browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-gpu'
      ]
    });
  }

  async crawlDomains(options: CrawlOptions): Promise<void> {
    if (!this.browser) {
      await this.initialize();
    }

    await storage.updateCrawlJob(options.jobId, { status: 'running' });

    const results: CrawlResult[] = [];
    let totalEmailsFound = 0;
    let totalPagesCrawled = 0;

    for (const domain of options.domains) {
      try {
        const domainProgress = await storage.createDomainProgress({
          jobId: options.jobId,
          domain,
          status: 'crawling',
          currentPage: 0,
          totalPages: 1,
          emailsFound: 0,
        });

        const result = await this.crawlSingleDomain(
          domain,
          options.crawlDepth,
          options.timeout,
          domainProgress.id
        );

        results.push(result);
        totalEmailsFound += result.emails.length;
        totalPagesCrawled += result.pageUrls.length;

        // Save extracted emails
        const uniqueEmails = new Set<string>();
        for (let i = 0; i < result.emails.length; i++) {
          const email = result.emails[i];
          if (!uniqueEmails.has(email)) {
            uniqueEmails.add(email);
            const emailData: InsertExtractedEmail = {
              jobId: options.jobId,
              email,
              domain,
              pageUrl: result.pageUrls[i] || `https://${domain}`,
              status: this.validateEmail(email) ? 'valid' : 'invalid',
            };
            await storage.createExtractedEmail(emailData);
          }
        }

        await storage.updateDomainProgress(domainProgress.id, {
          status: result.error ? 'failed' : 'completed',
          emailsFound: uniqueEmails.size,
          error: result.error,
          completedAt: new Date(),
        });

      } catch (error) {
        console.error(`Error crawling ${domain}:`, error);
        await storage.createDomainProgress({
          jobId: options.jobId,
          domain,
          status: 'failed',
          currentPage: 0,
          totalPages: 1,
          emailsFound: 0,
          error: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
        });
      }
    }

    // Update job completion status
    const allEmails = await storage.getEmailsByJobId(options.jobId);
    const uniqueEmailsSet = new Set(allEmails.map(e => e.email));

    await storage.updateCrawlJob(options.jobId, {
      status: 'completed',
      totalEmails: allEmails.length,
      uniqueEmails: uniqueEmailsSet.size,
      pagesCrawled: totalPagesCrawled,
      completedAt: new Date(),
    });
  }

  private async crawlSingleDomain(
    domain: string,
    maxDepth: number,
    timeoutSeconds: number,
    progressId: string
  ): Promise<CrawlResult> {
    if (!this.browser) throw new Error('Browser not initialized');

    const emails = new Set<string>();
    const visitedUrls = new Set<string>();
    const pageUrls: string[] = [];
    const urlsToVisit: { url: string; depth: number }[] = [];

    // Normalize domain
    const baseUrl = domain.startsWith('http') ? domain : `https://${domain}`;
    urlsToVisit.push({ url: baseUrl, depth: 0 });

    try {
      const page = await this.browser.newPage();
      page.setDefaultTimeout(timeoutSeconds * 1000);

      // Set user agent to avoid bot detection
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');

      while (urlsToVisit.length > 0) {
        const { url, depth } = urlsToVisit.shift()!;

        if (visitedUrls.has(url) || depth > maxDepth) continue;
        visitedUrls.add(url);
        pageUrls.push(url);

        try {
          await page.goto(url, { waitUntil: 'networkidle0', timeout: timeoutSeconds * 1000 });
          
          // Extract emails from page content
          const pageEmails = await page.evaluate(() => {
            const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
            const text = document.body.innerText;
            return text.match(emailRegex) || [];
          });

          pageEmails.forEach(email => emails.add(email.toLowerCase()));

          // Get links for next depth level
          if (depth < maxDepth) {
            const links = await page.evaluate((baseDomain) => {
              const anchors = Array.from(document.querySelectorAll('a[href]'));
              return anchors
                .map(a => (a as HTMLAnchorElement).href)
                .filter(href => {
                  try {
                    const url = new URL(href);
                    return url.hostname.includes(baseDomain) && 
                           !href.includes('mailto:') && 
                           !href.includes('tel:');
                  } catch {
                    return false;
                  }
                })
                .slice(0, 20); // Limit links per page
            }, new URL(baseUrl).hostname);

            links.forEach(link => {
              if (!visitedUrls.has(link)) {
                urlsToVisit.push({ url: link, depth: depth + 1 });
              }
            });
          }

          // Update progress
          await storage.updateDomainProgress(progressId, {
            currentPage: visitedUrls.size,
            totalPages: Math.max(visitedUrls.size, urlsToVisit.length + visitedUrls.size),
            emailsFound: emails.size,
          });

        } catch (pageError) {
          console.warn(`Failed to crawl page ${url}:`, pageError);
        }
      }

      await page.close();

      return {
        domain,
        emails: Array.from(emails),
        pageUrls,
      };

    } catch (error) {
      return {
        domain,
        emails: [],
        pageUrls: [],
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private validateEmail(email: string): boolean {
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    return emailRegex.test(email);
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

export const emailCrawler = new EmailCrawler();
