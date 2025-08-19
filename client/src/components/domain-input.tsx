import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Play, CheckCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

const formSchema = z.object({
  domains: z.string().min(1, "Please enter at least one domain"),
  crawlDepth: z.string().transform(Number),
  timeout: z.string().transform(Number),
});

interface DomainInputProps {
  onJobStarted: (jobId: string) => void;
}

export default function DomainInput({ onJobStarted }: DomainInputProps) {
  const { toast } = useToast();
  const [isValidating, setIsValidating] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      domains: "",
      crawlDepth: "2",
      timeout: "60",
    },
  });

  const validateMutation = useMutation({
    mutationFn: (domains: string[]) => api.validateDomains(domains),
    onSuccess: (data) => {
      const invalidDomains = data.results.filter(r => !r.isValid);
      if (invalidDomains.length > 0) {
        toast({
          title: "Validation Results",
          description: `${data.results.length - invalidDomains.length} valid domains, ${invalidDomains.length} invalid domains found.`,
          variant: invalidDomains.length === data.results.length ? "destructive" : "default",
        });
      } else {
        toast({
          title: "Validation Successful",
          description: `All ${data.results.length} domains are valid.`,
        });
      }
      setIsValidating(false);
    },
    onError: () => {
      toast({
        title: "Validation Failed",
        description: "Failed to validate domains. Please try again.",
        variant: "destructive",
      });
      setIsValidating(false);
    },
  });

  const crawlMutation = useMutation({
    mutationFn: api.startCrawl,
    onSuccess: (data) => {
      toast({
        title: "Extraction Started",
        description: "Email extraction has been initiated. You can monitor progress below.",
      });
      onJobStarted(data.jobId);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Extraction Failed",
        description: error.message || "Failed to start extraction. Please try again.",
        variant: "destructive",
      });
    },
  });

  const parseDomains = (domainsText: string): string[] => {
    return domainsText
      .split(/[\n,]/)
      .map(d => d.trim())
      .filter(d => d.length > 0);
  };

  const handleValidate = () => {
    const domainsText = form.getValues("domains");
    const domains = parseDomains(domainsText);
    
    if (domains.length === 0) {
      toast({
        title: "No domains entered",
        description: "Please enter at least one domain to validate.",
        variant: "destructive",
      });
      return;
    }

    if (domains.length > 10) {
      toast({
        title: "Too many domains",
        description: "Maximum 10 domains allowed per extraction.",
        variant: "destructive",
      });
      return;
    }

    setIsValidating(true);
    validateMutation.mutate(domains);
  };

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    const domains = parseDomains(values.domains);
    
    if (domains.length === 0) {
      toast({
        title: "No domains entered",
        description: "Please enter at least one domain to crawl.",
        variant: "destructive",
      });
      return;
    }

    if (domains.length > 10) {
      toast({
        title: "Too many domains",
        description: "Maximum 10 domains allowed per extraction.",
        variant: "destructive",
      });
      return;
    }

    crawlMutation.mutate({
      domains,
      crawlDepth: Number(values.crawlDepth),
      timeout: Number(values.timeout),
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Extract Email Addresses</h2>
        <p className="text-gray-600 text-sm">
          Enter one or more website domains to crawl and extract publicly available email addresses.
        </p>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="domains"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">
                  Website Domains
                  <span className="text-gray-400 font-normal ml-1">
                    (one per line or comma-separated)
                  </span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    data-testid="input-domains"
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none"
                    placeholder="example.com&#10;company.org&#10;website.net"
                  />
                </FormControl>
                <div className="flex items-center text-xs text-gray-500 mt-1">
                  <Info className="w-3 h-3 mr-1" />
                  Maximum 10 domains per extraction
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="crawlDepth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium text-gray-700">
                    Crawl Depth
                  </FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-crawl-depth">
                        <SelectValue placeholder="Select crawl depth" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="1">1 Level (Homepage only)</SelectItem>
                      <SelectItem value="2">2 Levels (Recommended)</SelectItem>
                      <SelectItem value="3">3 Levels (Thorough)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="timeout"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium text-gray-700">
                    Timeout (seconds)
                  </FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-timeout">
                        <SelectValue placeholder="Select timeout" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="30">30 seconds</SelectItem>
                      <SelectItem value="60">60 seconds</SelectItem>
                      <SelectItem value="90">90 seconds</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button 
              type="submit"
              data-testid="button-start-extraction"
              disabled={crawlMutation.isPending}
              className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center"
            >
              {crawlMutation.isPending ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                  Extracting...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start Extraction
                </>
              )}
            </Button>
            
            <Button 
              type="button"
              variant="outline"
              data-testid="button-validate-domains"
              onClick={handleValidate}
              disabled={isValidating || validateMutation.isPending}
              className="flex-1 sm:flex-none bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center"
            >
              {isValidating || validateMutation.isPending ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full mr-2" />
                  Validating...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Validate Only
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
