import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { CheckCircle, Clock, Loader2, StopCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

interface ProgressSectionProps {
  jobId: string;
  onJobCompleted: () => void;
}

export default function ProgressSection({ jobId, onJobCompleted }: ProgressSectionProps) {
  const { data: jobStatus, isLoading } = useQuery({
    queryKey: ['/api/crawl', jobId],
    refetchInterval: 2000, // Refetch every 2 seconds
    enabled: !!jobId,
  });

  useEffect(() => {
    if (jobStatus?.job.status === 'completed' || jobStatus?.job.status === 'failed') {
      onJobCompleted();
    }
  }, [jobStatus?.job.status, onJobCompleted]);

  if (isLoading || !jobStatus) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600">Loading...</span>
        </div>
      </div>
    );
  }

  const { job, domainProgress } = jobStatus;
  const completedDomains = domainProgress.filter(d => d.status === 'completed').length;
  const totalDomains = domainProgress.length;
  const overallProgress = totalDomains > 0 ? Math.round((completedDomains / totalDomains) * 100) : 0;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'crawling':
        return <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full" />;
      case 'failed':
        return <StopCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-50 border-green-100';
      case 'crawling':
        return 'bg-blue-50 border-blue-100';
      case 'failed':
        return 'bg-red-50 border-red-100';
      default:
        return 'bg-gray-50 border-gray-100';
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'crawling':
        return 'text-blue-600';
      case 'failed':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8" data-testid="progress-section">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Extraction Progress</h3>
        {job.status === 'running' && (
          <Button 
            variant="outline"
            size="sm"
            data-testid="button-stop-extraction"
            className="text-red-600 hover:text-red-700 text-sm font-medium transition-colors border-red-200 hover:border-red-300"
          >
            <StopCircle className="w-4 h-4 mr-1" />
            Stop
          </Button>
        )}
      </div>
      
      {/* Overall Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">Overall Progress</span>
          <span className="text-sm text-gray-600" data-testid="text-progress-percentage">
            {overallProgress}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>

      {/* Domain Progress */}
      <div className="space-y-3">
        {domainProgress.map((domain) => (
          <div
            key={domain.id}
            className={`flex items-center justify-between p-3 rounded-lg border ${getStatusColor(domain.status)}`}
            data-testid={`domain-progress-${domain.domain}`}
          >
            <div className="flex items-center">
              {getStatusIcon(domain.status)}
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">{domain.domain}</p>
                <p className="text-xs text-gray-600">
                  {domain.status === 'crawling' 
                    ? `Crawling pages... (${domain.currentPage}/${domain.totalPages})`
                    : domain.status === 'completed'
                    ? 'Completed successfully'
                    : domain.status === 'failed'
                    ? domain.error || 'Failed'
                    : 'Waiting...'
                  }
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={`text-sm font-semibold ${getStatusTextColor(domain.status)}`}>
                {domain.emailsFound > 0 ? `${domain.emailsFound} emails` : '-'}
              </p>
              {domain.emailsFound > 0 && (
                <p className="text-xs text-gray-500">found</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200">
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900" data-testid="text-total-emails">
            {job.totalEmails}
          </p>
          <p className="text-sm text-gray-600">Total Emails</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900" data-testid="text-unique-emails">
            {job.uniqueEmails}
          </p>
          <p className="text-sm text-gray-600">Unique Emails</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900" data-testid="text-pages-crawled">
            {job.pagesCrawled}
          </p>
          <p className="text-sm text-gray-600">Pages Crawled</p>
        </div>
      </div>
    </div>
  );
}
