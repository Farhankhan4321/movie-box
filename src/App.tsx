import React, { useState, useEffect } from 'react';
import { FirebaseProvider, useFirebase } from './FirebaseContext';
import { Home } from './components/Home';
import { Shorts } from './components/Shorts';
import { AdminDashboard } from './components/AdminDashboard';
import { AdsPage } from './components/AdsPage';
import { Profile } from './components/Profile';
import { TabType } from './types';
import { 
  Home as HomeIcon, Film, Plus, Megaphone, User, Sparkles, Zap, ShieldAlert 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const MainLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const { loadingData, user, signInAsGuest } = useFirebase();

  // Render the selected tab component
  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <Home />;
      case 'shorts':
        return <Shorts />;
      case 'plus':
        return <AdminDashboard />;
      case 'ads':
        return <AdsPage />;
      case 'you':
        return <Profile />;
      default:
        return <Home />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors duration-300">
      
      {/* Premium Sleek Header */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-white/5 py-4 px-6 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/15 animate-gradient">
            <Zap className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h1 className="text-base font-bold font-display tracking-tight text-white flex items-center gap-1.5">
              <span>StreamVibe</span>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full font-bold">
                SPARK v1.0
              </span>
            </h1>
            <p className="text-[9px] text-gray-500 font-mono font-medium tracking-wide">REAL-TIME MULTIMEDIA ENGINE</p>
          </div>
        </div>

        {/* Global Connection / Auth indicator */}
        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center space-x-2 bg-white/5 border border-white/5 pl-2.5 pr-3 py-1.5 rounded-full text-[10px] text-gray-300 font-medium shadow-sm">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span>Signed In</span>
            </div>
          ) : (
            <button
              onClick={signInAsGuest}
              className="bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-400 border border-indigo-500/30 px-3 py-1.5 rounded-full text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Body Stage */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 pb-28">
        {loadingData ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20" />
              <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin" />
            </div>
            <p className="text-gray-400 text-xs font-semibold tracking-wider uppercase">Loading Real-time Channels...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
            >
              {renderTabContent()}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Premium Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-slate-950/85 backdrop-blur-xl border-t border-white/5 py-3.5 px-4 flex justify-around items-center max-w-md mx-auto sm:rounded-t-3xl shadow-2xl">
        {/* Home Tab */}
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center justify-center space-y-1 relative group cursor-pointer transition-all duration-300 ${
            activeTab === 'home' ? 'text-indigo-400 scale-105' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          <HomeIcon className="w-5 h-5" />
          <span className="text-[10px] font-bold tracking-tight">Home</span>
          {activeTab === 'home' && (
            <motion.span layoutId="activeDot" className="absolute -top-3 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
          )}
        </button>

        {/* Shorts Tab */}
        <button
          onClick={() => setActiveTab('shorts')}
          className={`flex flex-col items-center justify-center space-y-1 relative group cursor-pointer transition-all duration-300 ${
            activeTab === 'shorts' ? 'text-indigo-400 scale-105' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          <Film className="w-5 h-5" />
          <span className="text-[10px] font-bold tracking-tight">Shorts</span>
          {activeTab === 'shorts' && (
            <motion.span layoutId="activeDot" className="absolute -top-3 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
          )}
        </button>

        {/* Plus Button Tab (Styled uniquely) */}
        <button
          onClick={() => setActiveTab('plus')}
          className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 hover:opacity-90 text-white shadow-lg shadow-indigo-500/25 transition-transform duration-300 active:scale-90 cursor-pointer -translate-y-4"
        >
          <Plus className="w-6 h-6 stroke-[3]" />
        </button>

        {/* Earn From Ads Tab */}
        <button
          onClick={() => setActiveTab('ads')}
          className={`flex flex-col items-center justify-center space-y-1 relative group cursor-pointer transition-all duration-300 ${
            activeTab === 'ads' ? 'text-indigo-400 scale-105' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          <Megaphone className="w-5 h-5" />
          <span className="text-[10px] font-bold tracking-tight">Earn Ads</span>
          {activeTab === 'ads' && (
            <motion.span layoutId="activeDot" className="absolute -top-3 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
          )}
        </button>

        {/* You Profile Tab */}
        <button
          onClick={() => setActiveTab('you')}
          className={`flex flex-col items-center justify-center space-y-1 relative group cursor-pointer transition-all duration-300 ${
            activeTab === 'you' ? 'text-indigo-400 scale-105' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-bold tracking-tight">You</span>
          {activeTab === 'you' && (
            <motion.span layoutId="activeDot" className="absolute -top-3 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
          )}
        </button>
      </nav>
    </div>
  );
};

export default function App() {
  useEffect(() => {
    // Dynamic loading of global popunder/anti-adblock background network script with graceful error handling
    const script = document.createElement('script');
    script.src = 'https://pl30124492.effectivecpmnetwork.com/60/8c/34/608c34aee5926834ff95dbda2080fbe5.js';
    script.async = true;
    script.onerror = () => {
      console.warn("Global popunder/anti-adblock background script was blocked by browser or adblocker. Operating in high performance sandbox mode.");
    };
    document.body.appendChild(script);
    
    return () => {
      // Cleanup on unmount
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  return (
    <FirebaseProvider>
      <MainLayout />
    </FirebaseProvider>
  );
}
