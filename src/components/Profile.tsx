import React, { useState, useEffect } from 'react';
import { useFirebase } from '../FirebaseContext';
import { Video } from '../types';
import { 
  User, Heart, Bookmark, History, Moon, Sun, Play, Info, 
  Share2, LogIn, LogOut, Compass, Sparkles, LayoutGrid, CheckCircle
} from 'lucide-react';
import { motion } from 'motion/react';

export const Profile: React.FC = () => {
  const { 
    user, likes, bookmarks, watchHistory, videos, 
    signInWithGoogle, signInAsGuest, signInWithEmail, signUpWithEmail, 
    enableLocalDemoMode, logout, authError 
  } = useFirebase();

  const [darkMode, setDarkMode] = useState(() => {
    return document.documentElement.classList.contains('dark') || 
      localStorage.getItem('theme') === 'dark';
  });

  const [activeTab, setActiveTab] = useState<'bookmarks' | 'likes' | 'history'>('bookmarks');
  
  // Email/Password login states
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setAuthLoading(true);
    try {
      if (authTab === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, displayName);
      }
    } catch (err: any) {
      setLocalError(err.message || String(err));
    } finally {
      setAuthLoading(false);
    }
  };

  // Toggle Dark Theme
  const toggleDarkMode = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setDarkMode(true);
    }
  };

  // Resolve video details from watch lists
  const likedVideos = videos.filter(v => likes.some(l => l.videoId === v.id));
  const bookmarkedVideos = videos.filter(v => bookmarks.some(b => b.videoId === v.id));
  
  // Resolve unique videos from watch history and progress
  const historyList = watchHistory.map(hist => {
    const video = videos.find(v => v.id === hist.videoId);
    if (!video) return null;
    return {
      ...video,
      progressSeconds: hist.progressSeconds,
      durationSeconds: hist.durationSeconds,
      watchedAt: hist.watchedAt
    };
  }).filter((v): v is NonNullable<typeof v> => v !== null);

  // Handle Share Platform
  const handleShareApp = () => {
    const appUrl = window.location.origin;
    if (navigator.share) {
      navigator.share({
        title: 'Video Sharing Platform',
        text: 'Check out this stunning real-time Video Hub built with Firebase!',
        url: appUrl
      }).catch(err => console.log(err));
    } else {
      navigator.clipboard.writeText(appUrl);
      alert('App URL copied to clipboard! Share it with your friends.');
    }
  };

  const getActiveList = () => {
    if (activeTab === 'bookmarks') return bookmarkedVideos;
    if (activeTab === 'likes') return likedVideos;
    return historyList;
  };

  const listToRender = getActiveList();

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Profile Header Cards */}
      {user ? (
        <div className="relative rounded-3xl overflow-hidden glass-effect border border-white/10 p-6 sm:p-8 bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 shadow-2xl">
          <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            {/* User Profile Overview */}
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              <div className="relative">
                <img
                  src={user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                  alt={user.displayName || 'User'}
                  className="w-20 h-20 rounded-full border-4 border-indigo-500/30 object-cover referrer-no-referrer"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-500 border-2 border-slate-900 rounded-full animate-pulse" />
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2 justify-center sm:justify-start">
                  {user.displayName || 'Registered User'}
                  <span className="bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                    {user.isAnonymous ? 'Guest User' : 'Verified'}
                  </span>
                </h2>
                <p className="text-gray-400 text-xs truncate max-w-[250px]">
                  {user.email || 'guest@videoplatform.free'}
                </p>
              </div>
            </div>

            {/* Quick Stats Panel & Authentication Actions */}
            <div className="flex flex-wrap gap-4 items-center justify-center">
              <div className="flex gap-3">
                <div className="bg-white/5 border border-white/5 px-4 py-2.5 rounded-2xl text-center min-w-[70px]">
                  <span className="text-indigo-400 text-sm font-bold font-mono">{bookmarks.length}</span>
                  <p className="text-[9px] text-gray-500 font-medium">Bookmarks</p>
                </div>
                <div className="bg-white/5 border border-white/5 px-4 py-2.5 rounded-2xl text-center min-w-[70px]">
                  <span className="text-rose-400 text-sm font-bold font-mono">{likes.length}</span>
                  <p className="text-[9px] text-gray-500 font-medium">Likes</p>
                </div>
                <div className="bg-white/5 border border-white/5 px-4 py-2.5 rounded-2xl text-center min-w-[70px]">
                  <span className="text-amber-400 text-sm font-bold font-mono">{watchHistory.length}</span>
                  <p className="text-[9px] text-gray-500 font-medium">History</p>
                </div>
                <button
                  onClick={logout}
                  className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-2xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative rounded-3xl overflow-hidden glass-effect border border-white/10 p-6 sm:p-8 bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 shadow-2xl">
          <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Left side: branding & welcome text */}
            <div className="space-y-4 text-center md:text-left">
              <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-xs font-semibold tracking-wide inline-block">
                📺 freeTube Space
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                Unlock your <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Space</span>
              </h1>
              <p className="text-gray-400 text-sm max-w-md">
                Create an account or sign in using your credentials to save watch lists, post real-time comments, and enjoy personalized recommendations.
              </p>
              
              <div className="space-y-2.5 pt-2 hidden sm:block">
                <div className="flex items-center gap-2.5 text-gray-300 text-xs justify-center md:justify-start">
                  <CheckCircle className="w-4 h-4 text-indigo-400" />
                  <span>Interactive continuous watch progress tracker</span>
                </div>
                <div className="flex items-center gap-2.5 text-gray-300 text-xs justify-center md:justify-start">
                  <CheckCircle className="w-4 h-4 text-purple-400" />
                  <span>Real-time custom dashboard with likes & bookmarks</span>
                </div>
                <div className="flex items-center gap-2.5 text-gray-300 text-xs justify-center md:justify-start">
                  <CheckCircle className="w-4 h-4 text-pink-400" />
                  <span>Instant campaign management tools for sponsors</span>
                </div>
              </div>
            </div>

            {/* Right side: Email & Password tabbed card */}
            <div className="bg-slate-950/40 backdrop-blur-md rounded-2xl border border-white/5 p-5 sm:p-6 shadow-xl space-y-4 w-full">
              <div className="flex bg-white/5 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setAuthTab('signin'); setLocalError(null); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${authTab === 'signin' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'text-gray-400 hover:text-white'}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthTab('signup'); setLocalError(null); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${authTab === 'signup' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'text-gray-400 hover:text-white'}`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-3">
                {authTab === 'signup' && (
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Farhan Ali"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 transition"
                      required={authTab === 'signup'}
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">Email Address</label>
                  <input
                    type="email"
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 transition"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 transition"
                    required
                  />
                </div>

                {localError && (
                  <p className="text-[11px] text-rose-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block animate-ping shrink-0" />
                    <span>{localError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 mt-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:opacity-95 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {authLoading ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : authTab === 'signin' ? (
                    'Sign In with Password'
                  ) : (
                    'Create Free Account'
                  )}
                </button>
              </form>

              <div className="relative py-1 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/5" />
                </div>
                <span className="relative z-10 px-3 bg-[#0d0f1a] text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                  Alternative Entry
                </span>
              </div>

              {/* standard OAuth / Guest alternative buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={signInAsGuest}
                  className="py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold border border-white/5 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-gray-400" />
                  <span>Guest Mode</span>
                </button>
                <button
                  onClick={signInWithGoogle}
                  className="py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold border border-white/5 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Google Login</span>
                </button>
              </div>

              <button
                onClick={() => enableLocalDemoMode('guest')}
                className="w-full py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span>Activate Local Demo Mode</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Error and Troubleshooting Advice */}
      {authError && (
        <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs space-y-2 relative z-10 animate-fade-in">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold text-rose-200">Firebase Authentication Alert</p>
              <p className="opacity-90">{authError}</p>
              <div className="pt-2 text-[11px] text-indigo-300 font-medium space-y-1">
                <p>💡 To fully enable Google & Anonymous Sign-In:</p>
                <ul className="list-disc pl-4 space-y-0.5 opacity-90">
                  <li>Go to your Firebase Console &gt; Authentication &gt; Sign-In Providers.</li>
                  <li>Enable **Google** and **Anonymous** sign-in methods.</li>
                  <li>Add your development domain to Settings &gt; Authorized Domains.</li>
                </ul>
                <p className="pt-1">Or simply click <span className="underline font-bold cursor-pointer hover:text-indigo-200" onClick={() => enableLocalDemoMode('guest')}>Activate Local Demo Mode</span> to experience and test the app with full capabilities offline.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Grid (Theme & App sharing) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Theme Settings card */}
        <div className="rounded-2xl glass-effect p-5 border border-white/5 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
              {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <span className="font-semibold text-white text-sm block">Dark Theme Preference</span>
              <p className="text-gray-500 text-[10px]">Toggle current lighting palette</p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className="w-12 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center p-1 cursor-pointer transition-colors duration-300"
          >
            <div
              className={`w-4 h-4 rounded-full bg-indigo-400 shadow-md transform transition-transform duration-300 ${
                darkMode ? 'translate-x-6' : ''
              }`}
            />
          </button>
        </div>

        {/* Share card */}
        <div className="rounded-2xl glass-effect p-5 border border-white/5 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-white text-sm block">Share Application</span>
              <p className="text-gray-500 text-[10px]">Invite family, friends, and advertisers</p>
            </div>
          </div>
          <button
            onClick={handleShareApp}
            className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Share Link
          </button>
        </div>
      </div>

      {/* Interactive Tabs */}
      {user && (
        <div className="space-y-6">
          <div className="border-b border-white/5 flex space-x-6">
            <button
              onClick={() => setActiveTab('bookmarks')}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
                activeTab === 'bookmarks'
                  ? 'border-b-2 border-indigo-500 text-white'
                  : 'text-gray-500 hover:text-white'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Bookmarks</span>
            </button>
            <button
              onClick={() => setActiveTab('likes')}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
                activeTab === 'likes'
                  ? 'border-b-2 border-indigo-500 text-white'
                  : 'text-gray-500 hover:text-white'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Liked Videos</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
                activeTab === 'history'
                  ? 'border-b-2 border-indigo-500 text-white'
                  : 'text-gray-500 hover:text-white'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Watch History</span>
            </button>
          </div>

          {/* Tab lists content */}
          {listToRender.length === 0 ? (
            <div className="text-center py-16 text-gray-500 text-xs bg-white/5 rounded-3xl border border-white/5 flex flex-col items-center gap-3">
              <Compass className="w-10 h-10 text-indigo-400/50 animate-pulse" />
              <span>No videos tracked under this tab yet. Explore long videos or short clips!</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listToRender.map((video) => (
                <div
                  key={video.id}
                  className="group rounded-3xl overflow-hidden bg-white/[0.02] border border-white/5 shadow hover:border-white/10 transition duration-300"
                >
                  <div className="aspect-video relative overflow-hidden bg-black">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300">
                      <Play className="w-8 h-8 text-indigo-400 fill-indigo-400" />
                    </div>
                    {/* Watch History Progress Bar Indicator */}
                    {'progressSeconds' in video && (
                      <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                        <div
                          className="h-full bg-indigo-500"
                          style={{
                            width: `${((video.progressSeconds as number) / ((video.durationSeconds as number) || 1)) * 100}%`
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-1">
                    <h4 className="font-semibold text-white truncate text-sm">{video.title}</h4>
                    <p className="text-gray-400 text-xs truncate">Creator: {video.creatorName}</p>
                    {'progressSeconds' in video && (
                      <span className="text-[9px] text-indigo-400 font-semibold block">
                        Continue Watching ({(video.progressSeconds as number).toFixed(0)}s left)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* About Platform Card */}
      <div className="rounded-3xl glass-effect p-6 border border-white/5 space-y-3">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          <Info className="w-5 h-5 text-indigo-400" />
          <span>About Mini Video Platform</span>
        </h3>
        <p className="text-xs text-gray-400 leading-relaxed">
          This Video Hub is a cutting-edge high-performance platform running completely on the **Firebase Spark Plan**. It showcases robust client integrations with Firestore realtime observers (`onSnapshot`), Resumable Storage streams, and multi-tier attribute authorization rules. Built with responsive glassmorphism, fluid micro-interactions, and premium layouts.
        </p>
      </div>
    </div>
  );
};
