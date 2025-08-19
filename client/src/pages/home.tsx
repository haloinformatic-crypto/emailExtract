import { useState } from "react";
import { Mail, HelpCircle, History } from "lucide-react";
import DomainInput from "@/components/domain-input";
import ProgressSection from "@/components/progress-section";
import ResultsTable from "@/components/results-table";

export default function Home() {
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  return (
    <div className="bg-gray-50 font-sans min-h-screen">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Mail className="text-white w-4 h-4" />
              </div>
              <h1 className="text-xl font-semibold text-gray-900">Email Extractor</h1>
            </div>
            <nav className="flex items-center space-x-6">
              <button className="text-gray-600 hover:text-gray-900 transition-colors flex items-center">
                <HelpCircle className="w-4 h-4 mr-2" />
                Help
              </button>
              <button className="text-gray-600 hover:text-gray-900 transition-colors flex items-center">
                <History className="w-4 h-4 mr-2" />
                History
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <DomainInput onJobStarted={setActiveJobId} />
        
        {activeJobId && (
          <ProgressSection 
            jobId={activeJobId} 
            onJobCompleted={() => setActiveJobId(null)} 
          />
        )}
        
        <ResultsTable jobId={activeJobId} />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Mail className="text-white w-3 h-3" />
                </div>
                <h3 className="font-semibold text-gray-900">Email Extractor</h3>
              </div>
              <p className="text-sm text-gray-600">
                Professional web crawling tool for extracting publicly available email addresses from websites.
              </p>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center">
                  <div className="w-1 h-1 bg-green-500 rounded-full mr-2"></div>
                  Bulk domain processing
                </li>
                <li className="flex items-center">
                  <div className="w-1 h-1 bg-green-500 rounded-full mr-2"></div>
                  Real-time progress tracking
                </li>
                <li className="flex items-center">
                  <div className="w-1 h-1 bg-green-500 rounded-full mr-2"></div>
                  CSV export functionality
                </li>
                <li className="flex items-center">
                  <div className="w-1 h-1 bg-green-500 rounded-full mr-2"></div>
                  Email validation
                </li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Support</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-gray-900 transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">API Reference</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Contact Support</a></li>
                <li><a href="#" className="hover:text-gray-900 transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-200 pt-6 mt-8">
            <p className="text-center text-sm text-gray-600">
              © 2024 Email Extractor. Built for professional use with respect for privacy and terms of service.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
