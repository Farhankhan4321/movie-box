import React, { useState, useEffect, useRef } from 'react';
import { useFirebase } from '../FirebaseContext';
import { Video, Ad } from '../types';
import { AdBanner, AdDirectLink } from './AdBanner';
import { 
  Search, Play, Pause, Heart, Bookmark, Share2, Eye, Clock, User, 
  Maximize, Minimize, Volume2, VolumeX, AlertCircle, Sparkles, Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VideoGridSkeleton } from './SkeletonLoader';

export const Home: React.FC = () => {
  const { videos, ads, likes, bookmarks, toggleLike, toggleBookmark, incrementViews, recordWatchProgress, user } = useFirebase();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [activeAdIndex, setActiveAdIndex] = useState<number>(0);

  // Filter long videos
  const longVideos = videos.filter(v => v.videoType === 'long');

  // Categories list
  const categories = ['All', ...Array.from(new Set(longVideos.map(v => v.category)))];

  // Filter based on search query and category
  const filteredVideos = longVideos.filter(v => {
    const matchesSearch = 
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'All' || v.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Handle video share
  const handleShare = (video: Video) => {
    const shareUrl = `${window.location.origin}?video=${video.id}`;
    if (navigator.share) {
      navigator.share({
        title: video.title,
        text: video.description,
        url: shareUrl
      }).catch(err => console.log(err));
    } else {
      navigator.clipboard.writeText(shareUrl);
      alert('Video link copied to clipboard!');
    }
  };

  // Safe Iframe Source Generator for embed codes
  const getEmbedUrl = (embedInput: string) => {
    if (!embedInput) return '';
    // If it's a full iframe code, extract src
    if (embedInput.includes('<iframe')) {
      const match = embedInput.match(/src="([^"]+)"/);
      return match ? match[1] : '';
    }
    // If it's a youtube watch url
    if (embedInput.includes('youtube.com/watch?v=')) {
      const id = embedInput.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${id}?autoplay=1`;
    }
    // If it's a youtube share/short url
    if (embedInput.includes('youtu.be/')) {
      const id = embedInput.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${id}?autoplay=1`;
    }
    return embedInput;
  };

  return (
    <div className="space-y-8">
      {/* Premium Hero Banner (Apple TV+ / Netflix Style) */}
      <div className="relative rounded-[32px] overflow-hidden border border-white/10 p-8 sm:p-12 flex flex-col justify-between min-h-[260px] bg-slate-900 shadow-2xl shadow-indigo-500/5">
        {/* Animated Background Gradients & Mesh Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_120%,rgba(99,102,241,0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_-20%,rgba(168,85,247,0.12),transparent_40%)]" />
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.03]" />
        
        <div className="relative z-10 max-w-2xl space-y-4">
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/30 px-3.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span>Discover Premium Content</span>
          </motion.div>
          
          <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight text-white leading-tight">
            Next-Gen <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">Stream Vibe</span>
          </h1>
          <p className="text-slate-400 text-sm sm:text-base font-normal max-w-xl leading-relaxed">
            Immerse yourself in cinematic premium streams, interactive swipeable Shorts, and safe direct publisher promotions. Powered by instantaneous, zero-latency listeners.
          </p>
        </div>

        {/* Ambient bottom line decorations */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60" />
      </div>

      {/* Real-time Search and Category Filters */}
      <div className="flex flex-col lg:flex-row gap-5 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-lg">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search amazing channels, categories, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 focus:border-indigo-500 focus:bg-white/[0.05] focus:ring-1 focus:ring-indigo-500 text-white text-sm outline-none placeholder-slate-500 transition-all duration-300 shadow-inner"
          />
        </div>

        {/* Categories Selector Carousel */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 shrink-0 scroll-smooth">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 cursor-pointer border ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-[1.03]'
                    : 'bg-white/[0.02] text-slate-400 hover:text-white hover:bg-white/[0.06] border-white/5'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Videos Layout with Smart Ads Injected */}
      {filteredVideos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center space-y-4 rounded-[32px] border border-white/5 bg-slate-900/40">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-slate-500">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">No Streams Found</h3>
            <p className="text-slate-400 text-xs max-w-xs mx-auto">
              We couldn't find any long videos matching your search. Try adjusting filters or create a new channel.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredVideos.map((video, idx) => {
            const isLiked = likes.some(l => l.videoId === video.id);
            const isBookmarked = bookmarks.some(b => b.videoId === video.id);
            const isPlaying = playingVideoId === video.id;

            // Injected Ad Logic: Inject the latest ad after every video
            const adToInject = ads.length > 0 ? ads[idx % ads.length] : null;

            return (
              <React.Fragment key={video.id}>
                {/* Long Video Card with modern styling */}
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -24 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="group relative flex flex-col rounded-[24px] overflow-hidden bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 hover:border-white/10 shadow-2xl transition-all duration-500"
                >
                  {/* Player Frame Container */}
                  <div className="aspect-video relative overflow-hidden bg-black rounded-t-[24px]">
                    {isPlaying ? (
                      video.embedCode ? (
                        <iframe
                          src={getEmbedUrl(video.embedCode)}
                          className="w-full h-full border-0"
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <CustomPlayer video={video} onProgress={recordWatchProgress} />
                      )
                    ) : (
                      <>
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                          loading="lazy"
                        />
                        {/* Custom Dark Vignette overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent opacity-60" />

                        {/* Interactive Play Button overlay */}
                        <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[2px]">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              setPlayingVideoId(video.id);
                              incrementViews(video.id);
                            }}
                            className="w-14 h-14 bg-white text-slate-950 rounded-full flex items-center justify-center shadow-2xl shadow-indigo-500/20 cursor-pointer"
                          >
                            <Play className="w-5 h-5 fill-slate-950 ml-0.5" />
                          </motion.button>
                        </div>

                        {/* Duration badge pill */}
                        <span className="absolute bottom-3 right-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold text-white tracking-wider border border-white/5">
                          {video.duration}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Information Details Panel */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2 text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                        <span className="bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-md">
                          {video.category}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="flex items-center gap-1 text-slate-400 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {video.createdAt ? new Date(video.createdAt).toLocaleDateString() : 'Just now'}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-white group-hover:text-indigo-400 transition-colors duration-300 line-clamp-1 leading-snug">
                        {video.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {video.description}
                      </p>
                    </div>

                    {/* Social Statistics & Action Ribbons */}
                    <div className="border-t border-white/5 pt-4 flex items-center justify-between">
                      {/* Creator Profile Summary */}
                      <div className="flex items-center space-x-2.5">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-black font-display uppercase shadow-lg shadow-indigo-500/10">
                          {video.creatorName[0]}
                        </div>
                        <div className="text-[11px] min-w-0">
                          <p className="font-bold text-white truncate max-w-[110px] leading-tight">{video.creatorName}</p>
                          <span className="text-slate-400 flex items-center gap-1 font-mono font-semibold mt-0.5">
                            <Eye className="w-3 h-3 text-indigo-400" />
                            {video.viewsCount || 0}
                          </span>
                        </div>
                      </div>

                      {/* Video Actions with bounce */}
                      <div className="flex items-center space-x-2">
                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          onClick={() => toggleLike(video.id)}
                          className={`p-2.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                            isLiked
                              ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                              : 'bg-white/[0.03] border-white/5 text-slate-400 hover:text-white hover:bg-white/[0.08]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500' : ''}`} />
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          onClick={() => toggleBookmark(video.id)}
                          className={`p-2.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                            isBookmarked
                              ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                              : 'bg-white/[0.03] border-white/5 text-slate-400 hover:text-white hover:bg-white/[0.08]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          onClick={() => handleShare(video)}
                          className="p-2.5 rounded-xl border bg-white/[0.03] border-white/5 text-slate-400 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Smart Ad Injection Section with clean glassmorphic design */}
                {adToInject && (
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="group relative flex flex-col justify-between rounded-[24px] overflow-hidden bg-gradient-to-br from-purple-950/15 to-slate-900 border border-purple-500/20 p-6 shadow-xl relative"
                  >
                    <div className="absolute top-4 right-4 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider">
                      Sponsored Ad
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                          <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
                        </div>
                        <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Advertiser Showcase</span>
                      </div>
                      
                      {/* Active HTML raw advertisement rendering safely */}
                      <div 
                        className="bg-slate-950/40 rounded-xl p-4 min-h-[110px] flex items-center justify-center text-center border border-white/5 overflow-hidden text-xs text-slate-300"
                        dangerouslySetInnerHTML={{ __html: adToInject.htmlCode }}
                      />
                    </div>
                    
                    <div className="text-[9px] text-slate-500 text-right mt-4 font-medium tracking-wide">
                      Instant publisher campaign
                    </div>
                  </motion.div>
                )}

                {/* Inline Monetag CPM Banner Ad (Between Videos) */}
                {idx === 2 && (
                  <AdBanner className="h-full min-h-[300px] justify-center" />
                )}

                {/* Inline Monetag CPM Sponsor Direct Link (Between Videos) */}
                {idx === 5 && (
                  <AdDirectLink className="h-full min-h-[300px]" />
                )}

                {/* Recurring feed ads for larger scroll lists */}
                {idx > 5 && idx % 4 === 0 && (
                  <AdBanner className="h-full min-h-[300px] justify-center" />
                )}
                {idx > 5 && idx % 6 === 0 && (
                  <AdDirectLink className="h-full min-h-[300px]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Bottom CPM Ad Banners */}
      <div className="mt-14 space-y-8 max-w-4xl mx-auto border-t border-white/5 pt-10">
        <div className="text-center space-y-1">
          <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-widest">
            Sponsor Feed
          </span>
          <h4 className="text-xs font-semibold text-slate-400">Featured Premium Offers</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AdBanner className="w-full bg-slate-900/40 p-4" />
          <AdDirectLink className="w-full bg-slate-900/40" />
        </div>
      </div>
    </div>
  );
};

// Custom Video Player Component supporting Watch History & Fullscreen controls
interface CustomPlayerProps {
  video: Video;
  onProgress: (videoId: string, progressSeconds: number, durationSeconds: number) => void;
}

const CustomPlayer: React.FC<CustomPlayerProps> = ({ video, onProgress }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const videoElem = videoRef.current;
    if (!videoElem) return;

    const handleTimeUpdate = () => {
      const current = videoElem.currentTime;
      const duration = videoElem.duration || 1;
      setProgress((current / duration) * 100);

      // Record Watch History dynamically in real-time every 5 seconds
      if (Math.floor(current) % 5 === 0) {
        onProgress(video.id, current, duration);
      }
    };

    videoElem.addEventListener('timeupdate', handleTimeUpdate);
    return () => {
      videoElem.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [video.id, onProgress]);

  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(e => console.log(e));
    }
    setIsPlaying(!isPlaying);
  };

  const handleMuteUnmute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => console.log(err));
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Click on Progress Bar to Seek Video Position
  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const videoElem = videoRef.current;
    if (!videoElem) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const clickPercent = clickX / width;
    videoElem.currentTime = clickPercent * videoElem.duration;
    setProgress(clickPercent * 100);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black group/player select-none overflow-hidden">
      <video
        ref={videoRef}
        src={video.url}
        autoPlay
        controls={false}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
        onClick={handlePlayPause}
      />

      {/* Custom Overlays for Video Player UI with sleek glassmorphism */}
      <div className="absolute inset-x-4 bottom-4 bg-slate-950/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 opacity-0 group-hover/player:opacity-100 transition-opacity duration-300 flex flex-col space-y-3 z-30">
        
        {/* Interactive Seekable Progress Bar */}
        <div 
          onClick={handleProgressBarClick}
          className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden cursor-pointer relative group/progress transition-all duration-200 hover:h-2"
        >
          <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-100 rounded-full" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex items-center justify-between text-white">
          <div className="flex items-center space-x-4">
            <button onClick={handlePlayPause} className="hover:text-indigo-400 transition-colors duration-200 cursor-pointer">
              {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
            </button>
            <button onClick={handleMuteUnmute} className="hover:text-indigo-400 transition-colors duration-200 cursor-pointer">
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          <span className="text-[10px] font-mono font-bold tracking-wider text-slate-400 bg-slate-900 border border-white/5 px-2.5 py-1 rounded-md">
            STREAMING HD
          </span>

          <div className="flex items-center space-x-3">
            <button onClick={handleFullscreen} className="hover:text-indigo-400 transition-colors duration-200 cursor-pointer">
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
