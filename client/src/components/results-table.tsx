import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Download, Filter, Copy, ChevronLeft, ChevronRight, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface ResultsTableProps {
  jobId: string | null;
}

export default function ResultsTable({ jobId }: ResultsTableProps) {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const itemsPerPage = 5;

  const { data: jobStatus } = useQuery({
    queryKey: ['/api/crawl', jobId],
    enabled: !!jobId,
    refetchInterval: jobId ? 2000 : false,
  });

  const filteredEmails = useMemo(() => {
    if (!jobStatus?.extractedEmails) return [];

    let filtered = jobStatus.extractedEmails;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(email =>
        email.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        email.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
        email.pageUrl.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (filterStatus !== "all") {
      filtered = filtered.filter(email => email.status === filterStatus);
    }

    return filtered;
  }, [jobStatus?.extractedEmails, searchTerm, filterStatus]);

  const paginatedEmails = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredEmails.slice(startIndex, endIndex);
  }, [filteredEmails, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredEmails.length / itemsPerPage);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedEmails(new Set(paginatedEmails.map(email => email.id)));
    } else {
      setSelectedEmails(new Set());
    }
  };

  const handleSelectEmail = (emailId: string, checked: boolean) => {
    const newSelected = new Set(selectedEmails);
    if (checked) {
      newSelected.add(emailId);
    } else {
      newSelected.delete(emailId);
    }
    setSelectedEmails(newSelected);
  };

  const handleCopyEmail = async (emailAddress: string) => {
    try {
      await navigator.clipboard.writeText(emailAddress);
      toast({
        title: "Email copied",
        description: `${emailAddress} has been copied to your clipboard.`,
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Failed to copy email to clipboard.",
        variant: "destructive",
      });
    }
  };

  const handleExport = () => {
    if (!jobId) return;
    const exportUrl = api.exportResults(jobId);
    window.open(exportUrl, '_blank');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="w-3 h-3 text-green-600" />;
      case 'invalid':
        return <XCircle className="w-3 h-3 text-red-600" />;
      default:
        return <AlertTriangle className="w-3 h-3 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'valid':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            {getStatusIcon(status)}
            <span className="ml-1">Valid</span>
          </Badge>
        );
      case 'invalid':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            {getStatusIcon(status)}
            <span className="ml-1">Invalid</span>
          </Badge>
        );
      default:
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
            {getStatusIcon(status)}
            <span className="ml-1">Unverified</span>
          </Badge>
        );
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `Found ${diffInMinutes} minutes ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `Found ${diffInHours} hours ago`;
    return `Found on ${date.toLocaleDateString()}`;
  };

  if (!jobId || !jobStatus) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 text-center">
          <div className="text-gray-400 mb-4">
            <Search className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Results Yet</h3>
          <p className="text-gray-600">Start an extraction to see email results here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200" data-testid="results-table">
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Extraction Results</h3>
            <p className="text-sm text-gray-600 mt-1">
              <span data-testid="text-results-count">{jobStatus.job.uniqueEmails}</span> unique email addresses found from{' '}
              <span>{jobStatus.job.domains.length}</span> domains
            </p>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search emails..."
                data-testid="input-search-emails"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm w-full sm:w-64"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                onClick={handleExport}
                data-testid="button-export-csv"
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
              
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                data-testid="select-status-filter"
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-300 focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="valid">Valid Only</option>
                <option value="invalid">Invalid Only</option>
                <option value="unverified">Unverified Only</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto">
        {filteredEmails.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-gray-400 mb-4">
              <Search className="w-8 h-8 mx-auto" />
            </div>
            <p className="text-gray-600">No emails match your search criteria.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  <Checkbox
                    checked={selectedEmails.size === paginatedEmails.length && paginatedEmails.length > 0}
                    onCheckedChange={handleSelectAll}
                    data-testid="checkbox-select-all"
                    className="mr-2"
                  />
                  Email Address
                </th>
                <th className="text-left py-3 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Domain
                </th>
                <th className="text-left py-3 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Found On Page
                </th>
                <th className="text-left py-3 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="text-center py-3 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {paginatedEmails.map((email) => (
                <tr 
                  key={email.id} 
                  className="hover:bg-gray-50 transition-colors"
                  data-testid={`row-email-${email.id}`}
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center">
                      <Checkbox
                        checked={selectedEmails.has(email.id)}
                        onCheckedChange={(checked) => handleSelectEmail(email.id, checked as boolean)}
                        className="mr-3"
                      />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{email.email}</p>
                        <p className="text-xs text-gray-500">{formatDate(email.extractedAt)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-sm text-gray-900">{email.domain}</span>
                  </td>
                  <td className="py-4 px-6">
                    <a 
                      href={email.pageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:text-blue-800 underline truncate block max-w-xs"
                      title={email.pageUrl}
                    >
                      {email.pageUrl}
                    </a>
                  </td>
                  <td className="py-4 px-6">
                    {getStatusBadge(email.status)}
                  </td>
                  <td className="py-4 px-6 text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyEmail(email.email)}
                      data-testid={`button-copy-${email.id}`}
                      className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                      title="Copy email"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600" data-testid="text-pagination-info">
              Showing <span className="font-medium">{Math.min((currentPage - 1) * itemsPerPage + 1, filteredEmails.length)}</span> to{' '}
              <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredEmails.length)}</span> of{' '}
              <span className="font-medium">{filteredEmails.length}</span> results
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                data-testid="button-previous-page"
                className="px-3 py-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(pageNum)}
                    data-testid={`button-page-${pageNum}`}
                    className={`px-3 py-1 text-sm ${
                      currentPage === pageNum
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-700 hover:text-gray-900'
                    } transition-colors`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                data-testid="button-next-page"
                className="px-3 py-1 text-sm text-gray-700 hover:text-gray-900 transition-colors"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
