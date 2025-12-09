import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function LoadingScreen({ isLoading, onComplete, pageType = 'notebook' }) {
  const [progress, setProgress] = useState(0);
  const [dataLoaded, setDataLoaded] = useState(false);
  
  const loadingText = pageType === 'timetracking' 
    ? 'Zeiterfassung wird geladen...' 
    : 'Notizbuch wird geladen...';

  // Lade alle Daten vorab
  useEffect(() => {
    if (isLoading && !dataLoaded) {
      const loadData = async () => {
        try {
          // Lade alle wichtigen Daten parallel
          await Promise.all([
            base44.entities.Notebook.list('-updated_date'),
            base44.entities.Task.list('-created_date'),
            base44.entities.Category.list('order'),
            base44.entities.TimeEntry.list('-date'),
            base44.entities.NoteTemplate.list(),
            base44.functions.invoke('getCalendarEvents').catch(() => null),
            base44.functions.invoke('getGoogleTasks').catch(() => null),
          ]);
          setDataLoaded(true);
        } catch (e) {
          console.error('Fehler beim Vorladen:', e);
          setDataLoaded(true); // Trotzdem fortfahren
        }
      };
      loadData();
    }
  }, [isLoading, dataLoaded]);

  useEffect(() => {
    if (isLoading) {
      const interval = setInterval(() => {
        setProgress(prev => {
          // Warte bei 90% bis Daten geladen sind
          if (prev >= 90 && !dataLoaded) {
            return 90;
          }
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => onComplete?.(), 300);
            return 100;
          }
          // Schneller am Anfang, langsamer gegen Ende
          const increment = prev < 60 ? 8 : prev < 90 ? 4 : 2;
          return Math.min(prev + increment, 100);
        });
      }, 80);
      return () => clearInterval(interval);
    }
  }, [isLoading, onComplete, dataLoaded]);

  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[9999] bg-[#FFED00] flex flex-col items-center justify-center"
        >
          {/* Logo */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="mb-8"
          >
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d96b207ccdac64296d729/afea2d0e9_C_90_years_kaercher_landingpage_630x310_1.jpg" 
              alt="90 Years Kärcher"
              className="w-80 max-w-[80vw] rounded-lg shadow-2xl"
            />
          </motion.div>

          {/* Loading Text */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-[#000000] font-bold text-lg mb-6"
          >
            {loadingText}
          </motion.p>

          {/* Progress Bar Container */}
          <motion.div
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "20rem" }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="max-w-[80vw]"
          >
            <div className="h-2 bg-black/20 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-[#000000] rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.1 }}
              />
            </div>
            
            {/* Progress Percentage */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-center text-[#000000]/70 text-sm mt-3 font-medium"
            >
              {progress}%
            </motion.p>
          </motion.div>

          {/* Decorative dots */}
          <motion.div 
            className="absolute bottom-8 flex gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-2 h-2 bg-[#000000]/30 rounded-full"
                animate={{ 
                  scale: [1, 1.3, 1],
                  opacity: [0.3, 1, 0.3]
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  delay: i * 0.2
                }}
              />
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}