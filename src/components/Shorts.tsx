import React, { useState, useEffect, useRef } from 'react';
import { useFirebase } from '../FirebaseContext';
import { Video, Comment } from '../types';
import { 
  Heart, MessageCircle, Share2, Eye, Volume2, VolumeX, Play, Pause,
  ChevronUp, ChevronDown, Send, X, Clock, User, Award, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ShortsSkeleton } from './SkeletonLoader';

export const Shorts: React.FC = () => {
  const { videos, likes, toggleLike, incrementViews, user } = useFirebase();
  const [activeShortIdx, setActiveShortIdx] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showComments, setShowComments] = useState<string | null>(null);

  const shorts = videos.filter(v => v.videoType === 'short');

  if (shorts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <Sparkles className="w-16 h-16 text-purple-400/50 animate-pulse" />
        <h3 className="text-xl font-bold text-white">No Shorts Available</h3>
        <p className="text-gray-500 max-w-sm">
          No short vertical videos uploaded yet. Go to the Admin dashboard via the Plus (+) tab to upload some!
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex justify-center items-center h-[calc(100vh-140px)] sm:h-[calc(100vh-100px)]">
      {/* Scrollable Container with Snap behavior */}
      <div className="w-full max-w-md h-full rounded-3xl overflow-hidden relative shadow-2xl bg-black border border-white/5">
        
        {/* We can scroll shorts with simple previous/next controls, or vertical swipe */}
        <AnimatePresence mode="wait">
          <ShortPlayer
            key={shorts[activeShortIdx]?.id}
            video={shorts[activeShortIdx]}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted(!isMuted)}
            onNext={() => activeShortIdx < shorts.length - 1 && setActiveShortIdx(activeShortIdx + 1)}
            onPrev={() => activeShortIdx > 0 && setActiveShortIdx(activeShortIdx - 1)}
            hasNext={activeShortIdx < shorts.length - 1}
            hasPrev={activeShortIdx > 0}
            onOpenComments={(id) => setShowComments(id)}
          />
        </AnimatePresence>
      </div>

      {/* Real-time Comments Drawer Modal */}
      <AnimatePresence>
        {showComments && (
          <CommentsDrawer
            videoId={showComments}
            onClose={() => setShowComments(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Internal Short Player implementation
interface ShortPlayerProps {
  video: Video;
  isMuted: boolean;
  onToggleMute: () => void;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
  onOpenComments: (id: string) => void;
}

const getEmbedUrl = (embedInput: string) => {
  if (!embedInput) return '';
  if (embedInput.includes('<iframe')) {
    const match = embedInput.match(/src="([^"]+)"/);
    return match ? match[1] : '';
  }
  // YouTube Shorts: youtube.com/shorts/XXXXX
  if (embedInput.includes('youtube.com/shorts/')) {
    const parts = embedInput.split('shorts/');
    const id = parts[1]?.split('?')[0]?.split('&')[0];
    return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&loop=1&playlist=${id}`;
  }
  if (embedInput.includes('youtube.com/watch?v=')) {
    const id = embedInput.split('v=')[1]?.split('&')[0];
    return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&loop=1&playlist=${id}`;
  }
  if (embedInput.includes('youtu.be/')) {
    const id = embedInput.split('youtu.be/')[1]?.split('?')[0];
    return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&loop=1&playlist=${id}`;
  }
  return embedInput;
};

const ShortPlayer: React.FC<ShortPlayerProps> = ({
  video, isMuted, onToggleMute, onNext, onPrev, hasNext, hasPrev, onOpenComments
}) => {
  const { likes, toggleLike, incrementViews, user } = useFirebase();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const isLiked = likes.some(l => l.videoId === video.id);

  // Trigger view increment once on load
  useEffect(() => {
    incrementViews(video.id);
  }, [video.id]);

  useEffect(() => {
    const videoElem = videoRef.current;
    if (!videoElem) return;

    // Handle play state on mute/unmute
    videoElem.muted = isMuted;

    const handleTimeUpdate = () => {
      setProgress((videoElem.currentTime / (videoElem.duration || 1)) * 100);
    };

    videoElem.addEventListener('timeupdate', handleTimeUpdate);
    return () => {
      videoElem.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [isMuted, video.id]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(e => console.log(e));
    }
    setIsPlaying(!isPlaying);
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}?video=${video.id}`;
    if (navigator.share) {
      navigator.share({
        title: video.title,
        text: video.description,
        url: shareUrl
      }).catch(err => console.log(err));
    } else {
      navigator.clipboard.writeText(shareUrl);
      alert('Short video link copied to clipboard!');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="absolute inset-0 flex flex-col justify-end text-white select-none overflow-hidden rounded-3xl"
    >
      {/* Video element or iframe embed */}
      {video.embedCode ? (
        <iframe
          src={getEmbedUrl(video.embedCode)}
          className="absolute inset-0 w-full h-full border-0 z-0"
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
          allowFullScreen
        />
      ) : (
        <video
          ref={videoRef}
          src={video.url}
          autoPlay
          loop
          playsInline
          referrerPolicy="no-referrer"
          onClick={togglePlay}
          className="absolute inset-0 w-full h-full object-cover z-0 cursor-pointer"
        />
      )}

      {/* Dark Ambient Vignette Overlays for Maximum Visibility */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/95 via-black/40 to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black/70 to-transparent z-10 pointer-events-none" />

      {/* Top HUD Row */}
      <div className="absolute top-5 left-5 right-5 z-20 flex justify-between items-center pointer-events-none">
        <div className="flex items-center space-x-2 bg-slate-950/60 backdrop-blur-md px-4 py-2 rounded-full text-[10px] font-black text-indigo-400 border border-white/10 uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5 animate-pulse text-indigo-400" />
          <span>Stream Shorts</span>
        </div>
        <button
          onClick={onToggleMute}
          className="p-2.5 bg-slate-950/60 backdrop-blur-md rounded-full border border-white/10 hover:bg-slate-900 transition-colors pointer-events-auto cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-white" />}
        </button>
      </div>

      {/* Desktop Chevron Helpers */}
      <div className="absolute right-5 top-1/3 -translate-y-1/2 z-20 flex flex-col space-y-2.5">
        {hasPrev && (
          <button
            onClick={onPrev}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 backdrop-blur-md rounded-full border border-white/10 transition text-white cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        )}
        {hasNext && (
          <button
            onClick={onNext}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 backdrop-blur-md rounded-full border border-white/10 transition text-white cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Play/Pause HUD Feedback */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center z-15 pointer-events-none">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-5 rounded-full bg-slate-950/80 backdrop-blur-md text-white border border-white/10"
          >
            <Play className="w-7 h-7 fill-white ml-0.5" />
          </motion.div>
        </div>
      )}

      {/* Bottom Information Overlay */}
      <div className="relative z-20 p-6 space-y-4 pointer-events-auto max-w-[calc(100%-80px)]">
        {/* Creator Identity */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-xs font-black font-display shadow-lg border border-white/15 uppercase">
            {video.creatorName[0]}
          </div>
          <div>
            <h4 className="font-bold text-sm text-white truncate max-w-[150px] leading-snug">{video.creatorName}</h4>
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Creator Partner</span>
          </div>
        </div>

        {/* Meta text details */}
        <div className="space-y-1">
          <h3 className="font-bold text-base leading-snug text-white tracking-tight line-clamp-1">{video.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{video.description}</p>
        </div>

        {/* Video tags */}
        {video.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {video.tags.map(t => (
              <span key={t} className="text-[9px] font-extrabold bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-md text-indigo-300 uppercase tracking-wide">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Sidebar Action Overlays */}
      <div className="absolute right-5 bottom-8 z-20 flex flex-col items-center space-y-5">
        {/* Like trigger */}
        <div className="flex flex-col items-center space-y-1">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => toggleLike(video.id)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 backdrop-blur-md border cursor-pointer ${
              isLiked 
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400' 
                : 'bg-slate-950/60 border-white/10 text-white hover:bg-slate-900'
            }`}
          >
            <Heart className={`w-5 h-5 ${isLiked ? 'fill-rose-500' : ''}`} />
          </motion.button>
          <span className="text-[10px] font-bold font-mono text-slate-300">{video.likesCount || 0}</span>
        </div>

        {/* Comments trigger */}
        <div className="flex flex-col items-center space-y-1">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => onOpenComments(video.id)}
            className="w-12 h-12 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-5 h-5 text-white" />
          </motion.button>
          <span className="text-[10px] font-bold font-mono text-slate-300">Comments</span>
        </div>

        {/* Share trigger */}
        <div className="flex flex-col items-center space-y-1">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleShare}
            className="w-12 h-12 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <Share2 className="w-5 h-5 text-white" />
          </motion.button>
          <span className="text-[10px] font-bold font-mono text-slate-300">Share</span>
        </div>

        {/* Views Count info */}
        <div className="flex flex-col items-center space-y-1">
          <div className="w-12 h-12 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/10 flex items-center justify-center text-slate-400">
            <Eye className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold font-mono text-slate-300">{video.viewsCount || 0}</span>
        </div>
      </div>

      {/* Progress timeline gauge bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-25 pointer-events-none">
        <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: `${progress}%` }} />
      </div>
    </motion.div>
  );
};

// Real-time Comments bottom-sheet drawer
interface CommentsDrawerProps {
  videoId: string;
  onClose: () => void;
}

const CommentsDrawer: React.FC<CommentsDrawerProps> = ({ videoId, onClose }) => {
  const { addComment, getComments, user } = useFirebase();
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Listen to comments in real-time
    const unsubscribe = getComments(videoId, (loadedComments) => {
      setComments(loadedComments);
    });

    return unsubscribe;
  }, [videoId]);

  // Scroll to top when comments load
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [comments.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      await addComment(videoId, commentText.trim());
      setCommentText('');
    } catch (err) {
      alert("Failed to submit comment, please check permissions.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 300 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 300 }}
      className="absolute inset-x-0 bottom-0 max-h-[70%] bg-slate-900 border-t border-white/10 rounded-t-3xl z-30 flex flex-col p-5 text-white"
    >
      <div className="flex justify-between items-center border-b border-white/5 pb-3">
        <h3 className="font-bold text-base flex items-center space-x-2">
          <span>Comments</span>
          <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-indigo-400">
            {comments.length}
          </span>
        </h3>
        <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition cursor-pointer">
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* Comments List */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-4 no-scrollbar">
        {comments.length === 0 ? (
          <div className="text-center py-10 text-gray-500 text-xs">
            No comments yet. Be the first to start the conversation!
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex items-start space-x-3 text-xs">
              <img
                src={comment.userAvatar}
                alt={comment.userName}
                className="w-7 h-7 rounded-full object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{comment.userName}</span>
                  <span className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {comment.createdAt ? new Date(comment.createdAt).toLocaleDateString() : 'Just now'}
                  </span>
                </div>
                <p className="text-gray-300 leading-relaxed">{comment.text}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input panel */}
      {user ? (
        <form onSubmit={handleSubmit} className="border-t border-white/5 pt-3 flex gap-2">
          <input
            type="text"
            placeholder="Type your comment here..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs outline-none focus:border-indigo-500 transition"
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 rounded-xl text-white transition flex items-center justify-center cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      ) : (
        <div className="text-center text-xs text-gray-500 border-t border-white/5 pt-3">
          Please sign in to add comments on videos.
        </div>
      )}
    </motion.div>
  );
};
