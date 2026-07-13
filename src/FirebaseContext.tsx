import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { 
  User, 
  signInWithPopup, 
  signInAnonymously, 
  signOut, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  where,
  setDoc, 
  doc, 
  deleteDoc, 
  updateDoc, 
  increment, 
  serverTimestamp 
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { Video, Ad, Comment, WatchHistory, Like, Bookmark } from './types';
import { getMedia, saveMedia, deleteMedia } from './lib/indexedDb';

// Aesthetic, high-quality pre-loaded default videos to guarantee content on fresh/unconfigured databases
const DEFAULT_VIDEOS: Video[] = [
  {
    id: 'default_long_1',
    title: 'Relaxing Nature & Ocean Waves 4K',
    description: 'Beautiful ambient footage of waves hitting sandy beaches under spectacular warm sunset lighting. Ideal for relaxation, focus, study, or sleep.',
    category: 'Nature',
    tags: ['relax', 'ocean', 'sunset', 'nature'],
    creatorName: 'Aesthetic Journeys',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-sunset-over-the-ocean-waves-and-beaches-43254-large.mp4',
    embedCode: '',
    videoType: 'long',
    thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    duration: '1:00',
    viewsCount: 12450,
    likesCount: 382,
    bookmarksCount: 94,
    createdAt: new Date('2026-06-01T12:00:00Z'),
    ownerId: 'system_default'
  },
  {
    id: 'default_short_1',
    title: 'Neon Cyberpunk City Drive 🚗💨',
    description: 'Chasing neon glows in the futuristic rain of the cyber districts.',
    category: 'Gaming',
    tags: ['cyberpunk', 'synthwave', 'lofi'],
    creatorName: 'PixelRunner',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-driving-in-a-futuristic-neon-city-at-night-42261-large.mp4',
    embedCode: '',
    videoType: 'short',
    thumbnailUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80',
    duration: '0:15',
    viewsCount: 894300,
    likesCount: 54200,
    bookmarksCount: 12050,
    createdAt: new Date('2026-06-15T18:00:00Z'),
    ownerId: 'system_default'
  },
  {
    id: 'default_long_2',
    title: 'Lofi Hip Hop Beats to Study & Relax',
    description: 'Chill aesthetic lofi beats to increase your productivity, coding flow, or deep focus. Perfect study companion.',
    category: 'Music',
    tags: ['lofi', 'music', 'study', 'relax'],
    creatorName: 'Lofi Station',
    url: '',
    embedCode: 'https://www.youtube.com/embed/jfKfPfyJRdk',
    videoType: 'long',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=800&q=80',
    duration: 'YouTube',
    viewsCount: 74210,
    likesCount: 2901,
    bookmarksCount: 884,
    createdAt: new Date('2026-06-20T10:30:00Z'),
    ownerId: 'system_default'
  },
  {
    id: 'default_short_2',
    title: 'Drone View of Majestic Snow Mountain Peak 🏔',
    description: 'Fly over the majestic alpine slopes of the Swiss Alps in 4K.',
    category: 'Nature',
    tags: ['drone', 'mountains', 'swiss', 'snow'],
    creatorName: 'Flyhigh Drone',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-snowy-mountain-peaks-43187-large.mp4',
    embedCode: '',
    videoType: 'short',
    thumbnailUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
    duration: '0:12',
    viewsCount: 543000,
    likesCount: 41200,
    bookmarksCount: 9430,
    createdAt: new Date('2026-06-25T14:20:00Z'),
    ownerId: 'system_default'
  }
];

interface FirebaseContextType {
  user: User | null;
  loadingAuth: boolean;
  isAdmin: boolean;
  videos: Video[];
  ads: Ad[];
  likes: Like[];
  bookmarks: Bookmark[];
  watchHistory: WatchHistory[];
  loadingData: boolean;
  signInWithGoogle: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  enableLocalDemoMode: (role?: 'guest' | 'admin') => void;
  logout: () => Promise<void>;
  toggleLike: (videoId: string) => Promise<void>;
  toggleBookmark: (videoId: string) => Promise<void>;
  recordWatchProgress: (videoId: string, progressSeconds: number, durationSeconds: number) => Promise<void>;
  addVideo: (videoData: Partial<Video>) => Promise<void>;
  deleteVideo: (videoId: string) => Promise<void>;
  addAd: (adHtml: string) => Promise<void>;
  deleteAd: (adId: string) => Promise<void>;
  addComment: (videoId: string, text: string) => Promise<void>;
  getComments: (videoId: string, callback: (comments: Comment[]) => void) => () => void;
  incrementViews: (videoId: string) => Promise<void>;
  verifyAdminPassword: (password: string) => Promise<boolean>;
  authError: string | null;
  setAuthError: (err: string | null) => void;
  isLocalMode: boolean;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
};

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Real Firebase Auth state
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [fbIsAdmin, setFbIsAdmin] = useState(false);

  // Local Demo Fallbacks
  const [isLocalMode, setIsLocalMode] = useState<boolean>(() => {
    return localStorage.getItem('local_mode_enabled') === 'true';
  });
  
  const [localUser, setLocalUser] = useState<any | null>(() => {
    const saved = localStorage.getItem('local_user_session');
    return saved ? JSON.parse(saved) : null;
  });

  const [authError, setAuthError] = useState<string | null>(null);

  // Real database state arrays
  const [dbVideos, setDbVideos] = useState<Video[]>([]);
  const [dbAds, setDbAds] = useState<Ad[]>([]);
  const [dbLikes, setDbLikes] = useState<Like[]>([]);
  const [dbBookmarks, setDbBookmarks] = useState<Bookmark[]>([]);
  const [dbWatchHistory, setDbWatchHistory] = useState<WatchHistory[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Local Storage persistence states
  const [localVideos, setLocalVideos] = useState<Video[]>(() => {
    const saved = localStorage.getItem('local_videos');
    return saved ? JSON.parse(saved) : [];
  });

  // State to hold local videos after resolving their IndexedDB binary blobs into live transient object URLs
  const [resolvedLocalVideos, setResolvedLocalVideos] = useState<Video[]>([]);

  useEffect(() => {
    let active = true;
    const objectUrlsToRevoke: string[] = [];

    const resolveVideos = async () => {
      const resolved = await Promise.all(localVideos.map(async (video) => {
        let liveUrl = video.url;
        let liveThumb = video.thumbnailUrl;

        if (video.url && video.url.startsWith('local-media://')) {
          const key = video.url.replace('local-media://', '');
          try {
            const blob = await getMedia(key);
            if (blob) {
              const objectUrl = URL.createObjectURL(blob);
              objectUrlsToRevoke.push(objectUrl);
              liveUrl = objectUrl;
            }
          } catch (e) {
            console.error("Failed to load local video from IndexedDB:", e);
          }
        }

        if (video.thumbnailUrl && video.thumbnailUrl.startsWith('local-media://')) {
          const key = video.thumbnailUrl.replace('local-media://', '');
          try {
            const blob = await getMedia(key);
            if (blob) {
              const objectUrl = URL.createObjectURL(blob);
              objectUrlsToRevoke.push(objectUrl);
              liveThumb = objectUrl;
            }
          } catch (e) {
            console.error("Failed to load local thumbnail from IndexedDB:", e);
          }
        }

        return {
          ...video,
          url: liveUrl,
          thumbnailUrl: liveThumb
        };
      }));

      if (active) {
        setResolvedLocalVideos(resolved);
      }
    };

    resolveVideos();

    return () => {
      active = false;
      // Revoke old object URLs to avoid memory leaks
      objectUrlsToRevoke.forEach(url => {
        try {
          URL.revokeObjectURL(url);
        } catch (e) {}
      });
    };
  }, [localVideos]);

  const [localAds, setLocalAds] = useState<Ad[]>(() => {
    const saved = localStorage.getItem('local_ads');
    return saved ? JSON.parse(saved) : [];
  });
  const [localLikes, setLocalLikes] = useState<Like[]>(() => {
    const saved = localStorage.getItem('local_likes');
    return saved ? JSON.parse(saved) : [];
  });
  const [localBookmarks, setLocalBookmarks] = useState<Bookmark[]>(() => {
    const saved = localStorage.getItem('local_bookmarks');
    return saved ? JSON.parse(saved) : [];
  });
  const [localHistory, setLocalHistory] = useState<WatchHistory[]>(() => {
    const saved = localStorage.getItem('local_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [localComments, setLocalComments] = useState<Comment[]>(() => {
    const saved = localStorage.getItem('local_comments');
    return saved ? JSON.parse(saved) : [];
  });

  // Resolve user: prioritize localMode if forced, otherwise fallback to live auth, then local session
  const user = useMemo(() => {
    if (isLocalMode) return localUser;
    return fbUser || localUser;
  }, [isLocalMode, fbUser, localUser]);

  // Resolve admin state
  const isAdmin = useMemo(() => {
    if (isLocalMode) return localUser?.isAdmin || false;
    return fbIsAdmin || localUser?.isAdmin || false;
  }, [isLocalMode, fbIsAdmin, localUser]);

  // Combine live database and local storage collections (avoiding duplicates)
  const videos = useMemo(() => {
    const combined = [...resolvedLocalVideos, ...dbVideos, ...DEFAULT_VIDEOS];
    const seen = new Set<string>();
    return combined.filter(v => {
      if (seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }, [resolvedLocalVideos, dbVideos]);

  const ads = useMemo(() => {
    const combined = [...localAds, ...dbAds];
    const seen = new Set<string>();
    return combined.filter(a => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });
  }, [localAds, dbAds]);

  const likes = useMemo(() => {
    if (isLocalMode) return localLikes;
    const combined = [...localLikes, ...dbLikes];
    const seen = new Set<string>();
    return combined.filter(l => {
      if (seen.has(l.id)) return false;
      seen.add(l.id);
      return true;
    });
  }, [isLocalMode, localLikes, dbLikes]);

  const bookmarks = useMemo(() => {
    if (isLocalMode) return localBookmarks;
    const combined = [...localBookmarks, ...dbBookmarks];
    const seen = new Set<string>();
    return combined.filter(b => {
      if (seen.has(b.id)) return false;
      seen.add(b.id);
      return true;
    });
  }, [isLocalMode, localBookmarks, dbBookmarks]);

  const watchHistory = useMemo(() => {
    if (isLocalMode) return localHistory;
    const combined = [...localHistory, ...dbWatchHistory];
    const seen = new Set<string>();
    const filtered = combined.filter(h => {
      if (seen.has(h.id)) return false;
      seen.add(h.id);
      return true;
    });
    // Sort in-memory desc by date
    return filtered.sort((a, b) => {
      const timeA = a.watchedAt instanceof Date ? a.watchedAt.getTime() : new Date(a.watchedAt).getTime();
      const timeB = b.watchedAt instanceof Date ? b.watchedAt.getTime() : new Date(b.watchedAt).getTime();
      return timeB - timeA;
    });
  }, [isLocalMode, localHistory, dbWatchHistory]);

  // Authentication observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFbUser(currentUser);
      setLoadingAuth(false);

      if (currentUser) {
        setAuthError(null);
        // Realtime check if they are admin in admins collection
        const adminDocRef = doc(db, 'admins', currentUser.uid);
        const unsubscribeAdmin = onSnapshot(adminDocRef, (docSnap) => {
          setFbIsAdmin(docSnap.exists());
        }, (error) => {
          console.warn("Live admin access token check skipped (using standard client rules):", error);
        });

        return () => unsubscribeAdmin();
      } else {
        setFbIsAdmin(false);
      }
    });

    return unsubscribe;
  }, []);

  // Real-time Database listeners
  useEffect(() => {
    // 1. Real-time Videos listener (Always listen, public access)
    const videosQuery = query(collection(db, 'videos'), orderBy('createdAt', 'desc'));
    const unsubscribeVideos = onSnapshot(videosQuery, (snapshot) => {
      const loadedVideos: Video[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loadedVideos.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Video);
      });
      setDbVideos(loadedVideos);
      setLoadingData(false);
    }, (error) => {
      console.warn("Could not retrieve real-time video feeds from Firestore (switched to default visual layout):", error);
      setLoadingData(false);
    });

    // 2. Real-time Ads listener (Public access)
    const adsQuery = query(collection(db, 'ads'), orderBy('createdAt', 'desc'));
    const unsubscribeAds = onSnapshot(adsQuery, (snapshot) => {
      const loadedAds: Ad[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loadedAds.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Ad);
      });
      setDbAds(loadedAds);
    }, (error) => {
      console.warn("Could not retrieve sponsor campaigns from Firestore (switched to local campaign fallbacks):", error);
    });

    return () => {
      unsubscribeVideos();
      unsubscribeAds();
    };
  }, []);

  // Real-time user-specific collections listeners (only when logged in with live Firebase)
  useEffect(() => {
    if (!fbUser || isLocalMode) {
      setDbLikes([]);
      setDbBookmarks([]);
      setDbWatchHistory([]);
      return;
    }

    // Likes listener (secure query)
    const likesQuery = query(collection(db, 'likes'), where('userId', '==', fbUser.uid));
    const unsubscribeLikes = onSnapshot(likesQuery, (snapshot) => {
      const loadedLikes: Like[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loadedLikes.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Like);
      });
      setDbLikes(loadedLikes);
    }, (error) => {
      console.warn("Firestore Likes list fetch bypassed:", error);
    });

    // Bookmarks listener (secure query)
    const bookmarksQuery = query(collection(db, 'bookmarks'), where('userId', '==', fbUser.uid));
    const unsubscribeBookmarks = onSnapshot(bookmarksQuery, (snapshot) => {
      const loadedBookmarks: Bookmark[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loadedBookmarks.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Bookmark);
      });
      setDbBookmarks(loadedBookmarks);
    }, (error) => {
      console.warn("Firestore Bookmarks list fetch bypassed:", error);
    });

    // History listener (secure query)
    const historyQuery = query(collection(db, 'history'), where('userId', '==', fbUser.uid));
    const unsubscribeHistory = onSnapshot(historyQuery, (snapshot) => {
      const loadedHistory: WatchHistory[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loadedHistory.push({
          id: docSnap.id,
          ...data,
          watchedAt: data.watchedAt?.toDate() || new Date(),
        } as WatchHistory);
      });
      setDbWatchHistory(loadedHistory);
    }, (error) => {
      console.warn("Firestore History list fetch bypassed:", error);
    });

    return () => {
      unsubscribeLikes();
      unsubscribeBookmarks();
      unsubscribeHistory();
    };
  }, [fbUser, isLocalMode]);

  // Auth Operations
  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsLocalMode(false);
      localStorage.setItem('local_mode_enabled', 'false');
    } catch (error: any) {
      console.error("Google sign in failed:", error);
      let errMsg = error.message || String(error);
      if (error.code === 'auth/popup-blocked') {
        errMsg = "Sign-in popup was blocked by your browser. Please allow popups or use Guest Mode / Local Demo Mode.";
      } else if (error.code === 'auth/unauthorized-domain' || error.code === 'auth/auth-domain-config-required') {
        errMsg = "This domain is not authorized in your Firebase project. Please add it to 'Authorized domains' in Firebase Console > Auth > Settings, or use Guest/Local Demo Mode.";
      } else if (error.code === 'auth/operation-not-allowed') {
        errMsg = "Google login is disabled in your Firebase console. Please enable it, or use Guest/Local Demo Mode.";
      }
      setAuthError(errMsg);
    }
  };

  const signInAsGuest = async () => {
    setAuthError(null);
    try {
      await signInAnonymously(auth);
      setIsLocalMode(false);
      localStorage.setItem('local_mode_enabled', 'false');
    } catch (error: any) {
      console.error("Anonymous guest sign in failed:", error);
      if (error.code === 'auth/operation-not-allowed') {
        // Automatically move to local sandbox demo mode so user experiences zero frictional blockage!
        setAuthError("Anonymous sign-in is disabled in your Firebase console. We have automatically activated a secure 'Local Demo Mode' for you to explore the app instantly!");
        enableLocalDemoMode('guest');
      } else {
        setAuthError(error.message || String(error));
      }
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    if (isLocalMode) {
      const name = email.split('@')[0];
      const dummyUser = {
        uid: `demo_user_${Math.random().toString(36).substring(2, 9)}`,
        displayName: name.charAt(0).toUpperCase() + name.slice(1),
        email: email,
        isAnonymous: false,
        photoURL: null,
        isAdmin: email.toLowerCase().includes('admin') || password === '87654321'
      };
      setLocalUser(dummyUser);
      localStorage.setItem('local_user_session', JSON.stringify(dummyUser));
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);
      setIsLocalMode(false);
      localStorage.setItem('local_mode_enabled', 'false');
    } catch (error: any) {
      console.error("Email sign in failed:", error);
      let errMsg = error.message || String(error);
      if (error.code === 'auth/network-request-failed' || error.code === 'auth/internal-error') {
        errMsg = "Network/Firebase is offline. We have logged you into a local sandbox session so you are not blocked!";
        enableLocalDemoMode('guest');
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errMsg = "Incorrect email or password. Please try again or sign up.";
      } else if (error.code === 'auth/operation-not-allowed') {
        errMsg = "Email/password authentication is not enabled in your Firebase Console. Please enable it under Auth > Sign-in method, or use Local Demo Mode!";
      }
      setAuthError(errMsg);
      throw error;
    }
  };

  const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
    setAuthError(null);
    if (isLocalMode) {
      const dummyUser = {
        uid: `demo_user_${Math.random().toString(36).substring(2, 9)}`,
        displayName: displayName || email.split('@')[0],
        email: email,
        isAnonymous: false,
        photoURL: null,
        isAdmin: email.toLowerCase().includes('admin') || password === '87654321'
      };
      setLocalUser(dummyUser);
      localStorage.setItem('local_user_session', JSON.stringify(dummyUser));
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName && userCredential.user) {
        await updateProfile(userCredential.user, { displayName });
      }
      setIsLocalMode(false);
      localStorage.setItem('local_mode_enabled', 'false');
    } catch (error: any) {
      console.error("Email sign up failed:", error);
      let errMsg = error.message || String(error);
      if (error.code === 'auth/email-already-in-use') {
        errMsg = "This email is already registered. Try signing in instead.";
      } else if (error.code === 'auth/weak-password') {
        errMsg = "Password should be at least 6 characters.";
      } else if (error.code === 'auth/invalid-email') {
        errMsg = "Please enter a valid email address.";
      } else if (error.code === 'auth/operation-not-allowed') {
        errMsg = "Email/password sign-up is not enabled in your Firebase Console. Please enable it in your Auth settings, or use Local Demo Mode!";
      }
      setAuthError(errMsg);
      throw error;
    }
  };

  const enableLocalDemoMode = (role: 'guest' | 'admin' = 'guest') => {
    setIsLocalMode(true);
    localStorage.setItem('local_mode_enabled', 'true');
    const dummyUser = {
      uid: role === 'admin' ? 'demo_admin_uid' : 'demo_guest_uid',
      displayName: role === 'admin' ? 'Demo Admin' : 'Demo Guest',
      email: role === 'admin' ? 'admin@local.app' : 'guest@local.app',
      isAnonymous: role === 'guest',
      photoURL: null,
      isAdmin: role === 'admin'
    };
    setLocalUser(dummyUser);
    localStorage.setItem('local_user_session', JSON.stringify(dummyUser));
    setAuthError(null);
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
    setIsLocalMode(false);
    localStorage.setItem('local_mode_enabled', 'false');
    setLocalUser(null);
    localStorage.removeItem('local_user_session');
    setAuthError(null);
  };

  // Likes System
  const toggleLike = async (videoId: string) => {
    const activeUser = user;
    if (!activeUser) {
      alert("Please sign in to like videos!");
      return;
    }
    const docId = `${activeUser.uid}_${videoId}`;
    const isLiked = likes.some(l => l.videoId === videoId);

    // Update state locally first (Optimistic UI)
    let updatedLikes = [...localLikes];
    if (isLiked) {
      updatedLikes = updatedLikes.filter(l => l.videoId !== videoId);
    } else {
      updatedLikes.push({
        id: docId,
        userId: activeUser.uid,
        videoId: videoId,
        createdAt: new Date()
      });
    }
    setLocalLikes(updatedLikes);
    localStorage.setItem('local_likes', JSON.stringify(updatedLikes));

    // Try live Firestore if authenticated and not in local mode
    if (!isLocalMode && fbUser) {
      const likeDocRef = doc(db, 'likes', docId);
      const videoDocRef = doc(db, 'videos', videoId);
      try {
        if (isLiked) {
          await deleteDoc(likeDocRef);
          await updateDoc(videoDocRef, { likesCount: increment(-1) }).catch(() => {});
        } else {
          await setDoc(likeDocRef, {
            userId: fbUser.uid,
            videoId: videoId,
            createdAt: serverTimestamp()
          });
          await updateDoc(videoDocRef, { likesCount: increment(1) }).catch(() => {});
        }
      } catch (error) {
        console.warn("Firestore like update bypassed, using local offline copy.", error);
      }
    }
  };

  // Bookmark System
  const toggleBookmark = async (videoId: string) => {
    const activeUser = user;
    if (!activeUser) {
      alert("Please sign in to bookmark videos!");
      return;
    }
    const docId = `${activeUser.uid}_${videoId}`;
    const isBookmarked = bookmarks.some(b => b.videoId === videoId);

    // Update state locally first (Optimistic UI)
    let updatedBookmarks = [...localBookmarks];
    if (isBookmarked) {
      updatedBookmarks = updatedBookmarks.filter(b => b.videoId !== videoId);
    } else {
      updatedBookmarks.push({
        id: docId,
        userId: activeUser.uid,
        videoId: videoId,
        createdAt: new Date()
      });
    }
    setLocalBookmarks(updatedBookmarks);
    localStorage.setItem('local_bookmarks', JSON.stringify(updatedBookmarks));

    if (!isLocalMode && fbUser) {
      const bookmarkDocRef = doc(db, 'bookmarks', docId);
      const videoDocRef = doc(db, 'videos', videoId);
      try {
        if (isBookmarked) {
          await deleteDoc(bookmarkDocRef);
          await updateDoc(videoDocRef, { bookmarksCount: increment(-1) }).catch(() => {});
        } else {
          await setDoc(bookmarkDocRef, {
            userId: fbUser.uid,
            videoId: videoId,
            createdAt: serverTimestamp()
          });
          await updateDoc(videoDocRef, { bookmarksCount: increment(1) }).catch(() => {});
        }
      } catch (error) {
        console.warn("Firestore bookmark update bypassed, using local offline copy.", error);
      }
    }
  };

  // Watch History and Continue Watching progress
  const recordWatchProgress = async (videoId: string, progressSeconds: number, durationSeconds: number) => {
    const activeUser = user;
    if (!activeUser) return;
    const docId = `${activeUser.uid}_${videoId}`;

    // Update local state
    const updatedHistory = [...localHistory].filter(h => h.videoId !== videoId);
    updatedHistory.unshift({
      id: docId,
      userId: activeUser.uid,
      videoId: videoId,
      watchedAt: new Date(),
      progressSeconds: progressSeconds,
      durationSeconds: durationSeconds
    });
    setLocalHistory(updatedHistory);
    localStorage.setItem('local_history', JSON.stringify(updatedHistory));

    if (!isLocalMode && fbUser) {
      const historyDocRef = doc(db, 'history', docId);
      try {
        await setDoc(historyDocRef, {
          userId: fbUser.uid,
          videoId: videoId,
          watchedAt: serverTimestamp(),
          progressSeconds: progressSeconds,
          durationSeconds: durationSeconds
        });
      } catch (error) {
        console.warn("Firestore history update bypassed.", error);
      }
    }
  };

  // Admin Verification Password Challenge
  const verifyAdminPassword = async (password: string): Promise<boolean> => {
    if (password === '87654321') {
      const activeUser = user;
      // If there's an active user, we can grant them local or remote admin privileges
      if (activeUser) {
        if (!isLocalMode && fbUser) {
          try {
            const adminDocRef = doc(db, 'admins', fbUser.uid);
            await setDoc(adminDocRef, {
              email: fbUser.email || 'Anonymous Admin',
              authorizedAt: serverTimestamp()
            });
            setFbIsAdmin(true);
          } catch (error) {
            console.warn("Writing live admin record failed, granting local admin privilege.", error);
          }
        }
        
        // Grant local state admin privileges
        const updatedUser = {
          ...activeUser,
          displayName: activeUser.displayName || 'Demo Admin',
          email: activeUser.email || 'admin@local.app',
          isAnonymous: false,
          isAdmin: true
        };
        setLocalUser(updatedUser);
        localStorage.setItem('local_user_session', JSON.stringify(updatedUser));
        return true;
      } else {
        // If they enter the password but have NO user session at all, we automatically
        // create and sign them in under a local Demo Admin account so they aren't blocked!
        enableLocalDemoMode('admin');
        return true;
      }
    }
    return false;
  };

  // Video Management (Upload)
  const addVideo = async (videoData: Partial<Video>) => {
    const activeUser = user;
    if (!activeUser) throw new Error("Must be logged in to upload");
    const videoId = 'vid_' + Math.random().toString(36).substring(2, 15);

    let finalUrl = videoData.url || '';
    let finalThumbnailUrl = videoData.thumbnailUrl || 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80';

    const getYoutubeThumbnail = (urlOrEmbed: string) => {
      let id = '';
      if (urlOrEmbed.includes('youtube.com/shorts/')) {
        id = urlOrEmbed.split('shorts/')[1]?.split('?')[0]?.split('&')[0];
      } else if (urlOrEmbed.includes('youtube.com/watch?v=')) {
        id = urlOrEmbed.split('v=')[1]?.split('&')[0];
      } else if (urlOrEmbed.includes('youtu.be/')) {
        id = urlOrEmbed.split('youtu.be/')[1]?.split('?')[0];
      } else if (urlOrEmbed.includes('youtube.com/embed/')) {
        id = urlOrEmbed.split('embed/')[1]?.split('?')[0]?.split('&')[0];
      }
      return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '';
    };

    if (videoData.embedCode) {
      const ytThumb = getYoutubeThumbnail(videoData.embedCode);
      if (ytThumb) finalThumbnailUrl = ytThumb;
    }

    if (videoData.videoFile) {
      const videoKey = `video/${videoId}`;
      try {
        await saveMedia(videoKey, videoData.videoFile);
        finalUrl = `local-media://${videoKey}`;
      } catch (err) {
        console.error("Failed to save local video binary in IndexedDB, using fallback url:", err);
      }
    }

    if (videoData.thumbnailFile) {
      const thumbKey = `thumb/${videoId}`;
      try {
        await saveMedia(thumbKey, videoData.thumbnailFile);
        finalThumbnailUrl = `local-media://${thumbKey}`;
      } catch (err) {
        console.error("Failed to save local thumbnail binary in IndexedDB, using fallback url:", err);
      }
    }

    const fullVideo: Video = {
      id: videoId,
      title: videoData.title || 'Untitled Video',
      description: videoData.description || '',
      category: videoData.category || 'General',
      tags: videoData.tags || [],
      creatorName: videoData.creatorName || activeUser.displayName || 'Anonymous Creator',
      url: finalUrl,
      embedCode: videoData.embedCode || '',
      videoType: videoData.videoType || 'long',
      thumbnailUrl: finalThumbnailUrl,
      duration: videoData.duration || '0:30',
      viewsCount: 0,
      likesCount: 0,
      bookmarksCount: 0,
      createdAt: new Date(),
      ownerId: activeUser.uid
    };

    // Save locally
    const updatedVideos = [fullVideo, ...localVideos];
    setLocalVideos(updatedVideos);
    localStorage.setItem('local_videos', JSON.stringify(updatedVideos));

    if (!isLocalMode && fbUser) {
      const videoDocRef = doc(db, 'videos', videoId);
      const firestorePayload = {
        title: fullVideo.title,
        description: fullVideo.description,
        category: fullVideo.category,
        tags: fullVideo.tags,
        creatorName: fullVideo.creatorName,
        url: fullVideo.url,
        embedCode: fullVideo.embedCode,
        videoType: fullVideo.videoType,
        thumbnailUrl: fullVideo.thumbnailUrl,
        duration: fullVideo.duration,
        viewsCount: 0,
        likesCount: 0,
        bookmarksCount: 0,
        createdAt: serverTimestamp(),
        ownerId: fbUser.uid
      };
      try {
        await setDoc(videoDocRef, firestorePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `videos/${videoId}`);
      }
    }
  };

  const deleteVideo = async (videoId: string) => {
    // Delete locally
    const updatedVideos = localVideos.filter(v => v.id !== videoId);
    setLocalVideos(updatedVideos);
    localStorage.setItem('local_videos', JSON.stringify(updatedVideos));

    try {
      await deleteMedia(`video/${videoId}`);
      await deleteMedia(`thumb/${videoId}`);
    } catch (err) {
      console.warn("Could not delete local IndexedDB media:", err);
    }

    if (!isLocalMode && fbUser) {
      const videoDocRef = doc(db, 'videos', videoId);
      try {
        await deleteDoc(videoDocRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `videos/${videoId}`);
      }
    }
  };

  // Ads Management
  const addAd = async (adHtml: string) => {
    const activeUser = user;
    if (!activeUser) throw new Error("Must be logged in to add ads");
    const adId = 'ad_' + Math.random().toString(36).substring(2, 15);

    const fullAd: Ad = {
      id: adId,
      htmlCode: adHtml,
      creatorName: activeUser.displayName || 'Admin',
      createdAt: new Date(),
      ownerId: activeUser.uid
    };

    const updatedAds = [fullAd, ...localAds];
    setLocalAds(updatedAds);
    localStorage.setItem('local_ads', JSON.stringify(updatedAds));

    if (!isLocalMode && fbUser) {
      const adDocRef = doc(db, 'ads', adId);
      const firestorePayload = {
        htmlCode: adHtml,
        creatorName: activeUser.displayName || 'Admin',
        createdAt: serverTimestamp(),
        ownerId: fbUser.uid
      };
      try {
        await setDoc(adDocRef, firestorePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `ads/${adId}`);
      }
    }
  };

  const deleteAd = async (adId: string) => {
    const updatedAds = localAds.filter(a => a.id !== adId);
    setLocalAds(updatedAds);
    localStorage.setItem('local_ads', JSON.stringify(updatedAds));

    if (!isLocalMode && fbUser) {
      const adDocRef = doc(db, 'ads', adId);
      try {
        await deleteDoc(adDocRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `ads/${adId}`);
      }
    }
  };

  // Comments Engine
  const addComment = async (videoId: string, text: string) => {
    const activeUser = user;
    if (!activeUser) throw new Error("Must be signed in to comment");
    const commentId = 'com_' + Math.random().toString(36).substring(2, 15);

    const commentPayload: Comment = {
      id: commentId,
      videoId,
      userId: activeUser.uid,
      userName: activeUser.displayName || 'Anonymous User',
      userAvatar: activeUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      text,
      createdAt: new Date()
    };

    const updatedComments = [commentPayload, ...localComments];
    setLocalComments(updatedComments);
    localStorage.setItem('local_comments', JSON.stringify(updatedComments));

    if (!isLocalMode && fbUser) {
      const commentDocRef = doc(db, 'comments', commentId);
      const firestorePayload = {
        videoId,
        userId: fbUser.uid,
        userName: commentPayload.userName,
        userAvatar: commentPayload.userAvatar,
        text,
        createdAt: serverTimestamp()
      };
      try {
        await setDoc(commentDocRef, firestorePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `comments/${commentId}`);
      }
    }
  };

  const getComments = (videoId: string, callback: (comments: Comment[]) => void) => {
    if (isLocalMode) {
      const filtered = localComments.filter(c => c.videoId === videoId);
      callback(filtered);
      return () => {};
    }

    const commentsQuery = query(collection(db, 'comments'), orderBy('createdAt', 'desc'));
    return onSnapshot(commentsQuery, (snapshot) => {
      const liveComments: Comment[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.videoId === videoId) {
          liveComments.push({
            id: docSnap.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
          } as Comment);
        }
      });

      const filteredLocal = localComments.filter(c => c.videoId === videoId);
      const combined = [...filteredLocal, ...liveComments];
      const seen = new Set<string>();
      const unique = combined.filter(c => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      });

      unique.sort((a, b) => {
        const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
        const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
        return dateB - dateA;
      });

      callback(unique);
    }, (error) => {
      console.warn("Firestore comments error, using offline local comments fallback: ", error);
      const filtered = localComments.filter(c => c.videoId === videoId);
      callback(filtered);
    });
  };

  const incrementViews = async (videoId: string) => {
    // Locally increment views immediately
    setLocalVideos(prev => prev.map(v => v.id === videoId ? { ...v, viewsCount: v.viewsCount + 1 } : v));

    if (!isLocalMode && fbUser) {
      const videoDocRef = doc(db, 'videos', videoId);
      try {
        await updateDoc(videoDocRef, {
          viewsCount: increment(1)
        });
      } catch (error) {
        console.warn("Firestore view increment skipped.", error);
      }
    }
  };

  return (
    <FirebaseContext.Provider value={{
      user,
      loadingAuth,
      isAdmin,
      videos,
      ads,
      likes,
      bookmarks,
      watchHistory,
      loadingData,
      signInWithGoogle,
      signInAsGuest,
      signInWithEmail,
      signUpWithEmail,
      enableLocalDemoMode,
      logout,
      toggleLike,
      toggleBookmark,
      recordWatchProgress,
      addVideo,
      deleteVideo,
      addAd,
      deleteAd,
      addComment,
      getComments,
      incrementViews,
      verifyAdminPassword,
      authError,
      setAuthError,
      isLocalMode
    }}>
      {children}
    </FirebaseContext.Provider>
  );
};
