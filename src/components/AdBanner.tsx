import React from 'react';
import { motion } from 'motion/react';

interface AdBannerProps {
  id?: string;
  className?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({ id, className = "" }) => {
  const adId = id || `ad-banner-${Math.random().toString(36).substring(2, 9)}`;

  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body, html { width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; background: transparent; overflow: hidden; }
        </style>
      </head>
      <body>
        <script type="text/javascript">
          atOptions = {
            'key' : '7c8bb2f93c022d5d8ab9f7be886722f4',
            'format' : 'iframe',
            'height' : 50,
            'width' : 320,
            'params' : {}
          };
        </script>
        <script type="text/javascript" src="https://www.highperformanceformat.com/7c8bb2f93c022d5d8ab9f7be886722f4/invoke.js"></script>
      </body>
    </html>
  `;

  return (
    <div className={`flex flex-col items-center justify-center p-3 rounded-2xl bg-white/[0.02] border border-white/5 shadow-xl ${className}`}>
      <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Sponsored Banner</span>
      <div className="w-full flex justify-center items-center h-[50px] overflow-hidden">
        <iframe
          id={adId}
          title="Sponsored Advertisement"
          srcDoc={srcDoc}
          width="320"
          height="50"
          frameBorder="0"
          scrolling="no"
          className="rounded-lg max-w-full"
          style={{ background: 'transparent' }}
        />
      </div>
    </div>
  );
};

export const AdDirectLink: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`relative flex flex-col justify-between rounded-[24px] overflow-hidden bg-gradient-to-br from-indigo-950/20 via-slate-900 to-indigo-900/10 border border-indigo-500/20 p-6 shadow-2xl transition-all duration-300 hover:border-indigo-400 group/link ${className}`}
    >
      <div className="absolute top-4 right-4 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-md text-[8px] font-extrabold uppercase tracking-wider">
        Exclusive Sponsor
      </div>

      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <span className="text-xs text-indigo-400">★</span>
          </div>
          <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Sponsor Promotion</span>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-sm font-bold text-white group-hover/link:text-indigo-400 transition-colors duration-300">
            Support StreamVibe Creator Partner
          </h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Click this exclusive link to access premium content downloads, custom setups, and special advertiser deals.
          </p>
        </div>
      </div>

      <a
        href="https://www.effectivecpmnetwork.com/bapwsqhc3n?key=c3ecfe1fff27b4bc5474b6cff0f22e9f"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center justify-center w-full px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all duration-300 shadow-lg shadow-indigo-600/20 cursor-pointer text-center"
      >
        Visit Sponsor Offer
      </a>
    </motion.div>
  );
};
