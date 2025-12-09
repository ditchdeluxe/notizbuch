
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Download, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import LoadingScreen from '@/components/LoadingScreen';

export default function Layout({ children, currentPageName }) {
  const [showLoading, setShowLoading] = useState(true);
  const [appReady, setAppReady] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Bestimme den Seitentyp für den Ladebildschirm
  const isTimeTrackingPage = currentPageName === 'NfcClock' || currentPageName === 'TimeTracking';
  const pageType = isTimeTrackingPage ? 'timetracking' : 'notebook';

  useEffect(() => {
    // Dark mode preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
    }
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('theme', newMode ? 'dark' : 'light');
  };

  const handleLoadingComplete = () => {
    setShowLoading(false);
    setAppReady(true);
  };

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  return (
    <>
      <LoadingScreen isLoading={showLoading} onComplete={handleLoadingComplete} pageType={pageType} />
      <div className={`min-h-screen flex flex-col transition-opacity duration-300 ${appReady ? 'opacity-100' : 'opacity-0'} ${isDarkMode ? 'dark-mode' : ''}`} style={{ fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        
        body {
                        font-family: 'Inter', sans-serif;
                        font-size: 13px;
                        background-color: #f9fafb;
                        margin: 0;
                        padding: 0;
                        color: #374151;
                        overflow-x: hidden;
                      }

                      /* Mobile: Kein horizontales Scrollen */
                      @media (max-width: 1023px) {
                        html, body, #root {
                          overflow-x: hidden;
                          max-width: 100vw;
                        }
                      }
        
        /* Scrollbar Styling */
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 3px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
        
        /* Custom focus styles */
                                    *:focus-visible {
                                      outline: 2px solid #FFED00;
                                      outline-offset: 2px;
                                    }
                                    [contenteditable]:focus,
                                    [contenteditable]:focus-visible {
                                      outline: none !important;
                                    }

                      /* Dark Mode */
                      .dark-mode {
                        background-color: #1a1a1a !important;
                        color: #e5e5e5;
                      }
                      .dark-mode .bg-white {
                        background-color: #2d2d2d !important;
                      }
                      .dark-mode .bg-gray-50, .dark-mode .bg-\\[\\#F7F7F6\\] {
                        background-color: #1a1a1a !important;
                      }
                      .dark-mode .text-gray-700, .dark-mode .text-\\[\\#000000\\] {
                        color: #e5e5e5 !important;
                      }
                      .dark-mode .text-gray-600, .dark-mode .text-\\[\\#7D7D7D\\] {
                        color: #a3a3a3 !important;
                      }
                      .dark-mode .text-gray-400, .dark-mode .text-\\[\\#9A9A9A\\] {
                        color: #737373 !important;
                      }
                      .dark-mode .border-gray-200, .dark-mode .border-\\[\\#D4D4D4\\], .dark-mode .border-\\[\\#E8E7E3\\] {
                        border-color: #404040 !important;
                      }
                      .dark-mode .hover\\:bg-gray-100:hover, .dark-mode .hover\\:bg-\\[\\#F7F7F6\\]:hover {
                        background-color: #3d3d3d !important;
                      }
                      .dark-mode input, .dark-mode textarea, .dark-mode select {
                        background-color: #2d2d2d !important;
                        color: #e5e5e5 !important;
                        border-color: #404040 !important;
                      }
                      .dark-mode [contenteditable] {
                        background-color: transparent !important;
                        color: #e5e5e5 !important;
                      }

                      /* Kärcher Brand Colors */
        :root {
          --primary: #FFED00;
          --black: #000000;
          --white: #FFFFFF;
          --gray: #6e6e6e;
          --secondary-teal: #238c96;
          --secondary-beige: #b1b0a1;
          --secondary-green: #4b8969;
        }
      `}</style>
      <div className="flex-1">
        {children}
      </div>
      <footer className={`border-t px-8 py-4 flex items-center justify-between ${isDarkMode ? 'border-gray-700 bg-[#2d2d2d]' : 'border-[#b1b0a1] bg-[#FFFFFF]'}`}>
                    <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-[#6e6e6e]'}`}>© 2025 Kärcher OFM-OM/AHA</span>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleDarkMode}
            className={`h-8 w-8 p-0 ${isDarkMode ? 'text-[#FFED00] hover:bg-gray-700' : 'text-[#7D7D7D] hover:bg-[#F7F7F6]'}`}
            title={isDarkMode ? 'Hell-Modus' : 'Dunkel-Modus'}
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="border-[#b1b0a1] text-[#6e6e6e] hover:bg-[#FFED00]/10">
              <Download className="w-4 h-4 mr-2" />
              Backup
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {notebooks.map((nb) => (
              <DropdownMenuItem 
                key={nb.id}
                onClick={async () => {
                  const response = await base44.functions.invoke('exportNotebookPdf', { notebookId: nb.id });
                  const blob = new Blob([response.data], { type: 'application/pdf' });
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${nb.title}_Backup.pdf`;
                  document.body.appendChild(a);
                  a.click();
                  window.URL.revokeObjectURL(url);
                  a.remove();
                }}
              >
                {nb.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </footer>
    </div>
    </>
  );
}
