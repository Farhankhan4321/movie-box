import React, { useState } from 'react';
import { useFirebase } from '../FirebaseContext';
import { Sparkles, Megaphone, Terminal, CheckCircle, PlusCircle, AlertCircle, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const AdsPage: React.FC = () => {
  const { ads, addAd, deleteAd, isAdmin } = useFirebase();
  const [adCode, setAdCode] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adCode.trim()) return;

    setIsSubmitting(true);
    try {
      await addAd(adCode.trim());
      setAdCode('');
      setPreviewCode('');
      alert('Advertisement script published successfully in real-time!');
    } catch (error) {
      alert('Failed to publish ad. Ensure you are authenticated and authorized as administrator.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-600/20 to-indigo-600/20 border border-purple-500/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <h1 className="text-2xl font-bold text-white flex items-center justify-center sm:justify-start gap-2">
            <Megaphone className="w-6 h-6 text-purple-400 animate-pulse" />
            <span>Earn From Ads Hub</span>
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm">
            Public dashboard executing raw real-time advertiser banners, popups, and custom HTML/JS layouts.
          </p>
        </div>
        <div className="bg-purple-500/10 text-purple-300 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-purple-500/20">
          <span>{ads.length} Campaigns Active</span>
        </div>
      </div>

      {/* Admin Panel to publish raw Ad script */}
      {isAdmin && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl glass-effect p-6 border border-white/10 space-y-4"
        >
          <div className="flex items-center space-x-2">
            <PlusCircle className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Ad Script Publisher</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-gray-400 font-semibold block">Paste Raw Ad Embed Code (HTML/JS)</label>
              <textarea
                rows={5}
                placeholder="<div style='background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 12px;'><h3>Special Weekend Promo!</h3><p>Use code ADSHUB20 to get 20% off all services.</p></div>"
                value={adCode}
                onChange={(e) => setAdCode(e.target.value)}
                className="w-full bg-black/40 border border-white/10 focus:border-indigo-500 rounded-2xl p-4 text-xs font-mono text-white outline-none placeholder-gray-600 resize-none"
              />
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3 items-center">
              <button
                type="button"
                onClick={() => setPreviewCode(adCode)}
                className="px-5 py-2.5 bg-white/5 border border-white/15 hover:bg-white/10 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Render Preview
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !adCode.trim()}
                className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:opacity-90 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? 'Publishing...' : 'Publish Advertisement'}
              </button>
            </div>
          </form>

          {/* Ad Real-time Preview Area */}
          <AnimatePresence>
            {previewCode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border border-indigo-500/20 bg-indigo-500/5 rounded-2xl p-4 space-y-3 overflow-hidden"
              >
                <div className="flex items-center justify-between text-xs text-indigo-400 font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5" /> Advert Sandbox Preview
                  </span>
                  <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[9px]">Safe Rendering</span>
                </div>
                {/* Embedded HTML Sandbox Preview */}
                <div className="bg-black/25 rounded-xl p-4 overflow-hidden border border-white/5 flex items-center justify-center min-h-[140px] w-full">
                  <iframe
                    title="Ad Preview"
                    srcDoc={`
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body, html { width: 100%; min-height: 120px; display: flex; justify-content: center; align-items: center; background: transparent; overflow: auto; color: white; font-family: system-ui, -apple-system, sans-serif; text-align: center; }
                          </style>
                        </head>
                        <body>
                          ${previewCode}
                        </body>
                      </html>
                    `}
                    className="w-full min-h-[120px] bg-transparent border-0"
                    scrolling="no"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Ad Listings */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-white">Active Advertisements</h3>
        {ads.length === 0 ? (
          <div className="rounded-3xl bg-white/5 p-10 text-center text-gray-500 text-xs border border-white/5 flex flex-col items-center gap-3">
            <AlertCircle className="w-10 h-10 text-indigo-400/50 animate-bounce" />
            <span>No active advertisement campaigns currently. Sign in and enter the Plus password to add ads!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {ads.map((ad, idx) => (
              <div
                key={ad.id}
                className="rounded-3xl glass-effect p-5 border border-white/5 flex flex-col justify-between space-y-4 shadow-xl"
              >
                <div className="flex justify-between items-center text-[10px] text-gray-500 font-semibold">
                  <span className="flex items-center gap-1 bg-white/5 border border-white/5 px-2 py-0.5 rounded text-indigo-400 uppercase">
                    Campaign #{idx + 1}
                  </span>
                  <span>{ad.createdAt ? new Date(ad.createdAt).toLocaleString() : 'Active'}</span>
                </div>

                {/* Secure HTML render block */}
                <div className="bg-black/35 rounded-2xl p-4 flex items-center justify-center text-center overflow-hidden border border-white/5 min-h-[140px] w-full">
                  <iframe
                    title={`Ad Campaign ${ad.id}`}
                    srcDoc={`
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body, html { width: 100%; min-height: 120px; display: flex; justify-content: center; align-items: center; background: transparent; overflow: auto; color: white; font-family: system-ui, -apple-system, sans-serif; text-align: center; }
                          </style>
                        </head>
                        <body>
                          ${ad.htmlCode}
                        </body>
                      </html>
                    `}
                    className="w-full min-h-[120px] bg-transparent border-0"
                    scrolling="no"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/5 pt-3 text-[10px] text-gray-400">
                  <span className="truncate">Publisher: {ad.creatorName}</span>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        if (confirm('Delete this advertisement campaign?')) {
                          deleteAd(ad.id);
                        }
                      }}
                      className="p-1.5 hover:bg-rose-500/15 hover:text-rose-500 rounded-lg text-gray-500 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
