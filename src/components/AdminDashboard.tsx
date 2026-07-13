import React, { useState, useEffect } from 'react';
import { useFirebase } from '../FirebaseContext';
import { Video, Ad } from '../types';
import { 
  Lock, PlusCircle, CheckCircle, AlertCircle, RefreshCw, X, 
  UploadCloud, Play, Film, Youtube, Trash2, Edit2, Clipboard, Globe 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

export const AdminDashboard: React.FC = () => {
  const { 
    isAdmin, verifyAdminPassword, addVideo, deleteVideo, videos, 
    addAd, logout, user, isLocalMode 
  } = useFirebase();

  // Authentication states
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [shouldShake, setShouldShake] = useState(false);

  // Forms states
  const [activeFormTab, setActiveFormTab] = useState<'upload_short' | 'upload_long' | 'embed_long' | 'embed_short' | 'ads_paste'>('upload_long');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Entertainment');
  const [tagsInput, setTagsInput] = useState('');
  const [creatorName, setCreatorName] = useState(user?.displayName || 'Admin');
  const [embedCode, setEmbedCode] = useState('');
  const [adHtmlCode, setAdHtmlCode] = useState('');

  // Upload progress states
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [remainingTime, setRemainingTime] = useState<string>('');
  const [uploadSpeed, setUploadSpeed] = useState<string>('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Edit states
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Password submission handler
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setShouldShake(false);

    const isSuccess = await verifyAdminPassword(password);
    if (isSuccess) {
      setPassword('');
    } else {
      setAuthError('Incorrect Admin Password! Try again.');
      setShouldShake(true);
    }
  };

  // Drag and Drop files handlers
  const handleDrop = (e: React.DragEvent<HTMLDivElement>, fileType: 'video' | 'thumbnail') => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (fileType === 'video') setVideoFile(file);
      else setThumbnailFile(file);
    }
  };

  // Upload controller utilizing uploadBytesResumable
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    setUploadSuccess(false);

    // Embed mode doesn't need Storage upload (supports long videos and shorts)
    if (activeFormTab === 'embed_long' || activeFormTab === 'embed_short') {
      if (!title || !embedCode) {
        setUploadError('Title and Embed Code are required!');
        return;
      }
      const type = activeFormTab === 'embed_short' ? 'short' : 'long';
      try {
        await addVideo({
          title,
          description,
          category,
          tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
          creatorName,
          embedCode,
          videoType: type,
          thumbnailUrl: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80',
          duration: type === 'short' ? '0:30' : '10:00'
        });
        setUploadSuccess(true);
        resetForm();
      } catch (err: any) {
        setUploadError(err.message || 'Failed to submit YouTube video embed.');
      }
      return;
    }

    // Ads Paste Form handler
    if (activeFormTab === 'ads_paste') {
      if (!adHtmlCode) {
        setUploadError('Raw Advertisement HTML/JS is required!');
        return;
      }
      try {
        await addAd(adHtmlCode);
        setUploadSuccess(true);
        resetForm();
      } catch (err: any) {
        setUploadError(err.message || 'Failed to publish Ad script.');
      }
      return;
    }

    // Storage uploads
    if (!videoFile) {
      setUploadError('Please select a video file to upload.');
      return;
    }

    const type = activeFormTab === 'upload_short' ? 'short' : 'long';

    // Local / Offline Upload Fallback Strategy
    if (isLocalMode) {
      setUploadProgress(15);
      const timer1 = setTimeout(() => setUploadProgress(45), 100);
      const timer2 = setTimeout(() => setUploadProgress(85), 250);
      const timer3 = setTimeout(async () => {
        setUploadProgress(100);
        try {
          await addVideo({
            title,
            description,
            category,
            tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
            creatorName,
            videoType: type,
            videoFile,
            thumbnailFile: thumbnailFile || undefined,
            duration: type === 'short' ? '0:15' : '2:15'
          });
          setUploadSuccess(true);
          resetForm();
        } catch (err: any) {
          setUploadError(`Local Save Error: ${err.message}`);
        } finally {
          setUploadProgress(null);
        }
      }, 400);
      return;
    }

    const folder = type === 'short' ? 'shorts' : 'long_videos';
    let videoRef;
    try {
      videoRef = ref(storage, `${folder}/${Date.now()}_${videoFile.name}`);
    } catch (err: any) {
      if (isLocalMode) {
        console.warn("Firebase Storage ref creation failed. Falling back to Local Mode Blob upload.", err);
        // Run fallback directly
        setUploadProgress(20);
        setTimeout(async () => {
          try {
            await addVideo({
              title,
              description,
              category,
              tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
              creatorName,
              videoType: type,
              videoFile,
              thumbnailFile: thumbnailFile || undefined,
              duration: type === 'short' ? '0:15' : '3:15'
            });
            setUploadSuccess(true);
            resetForm();
          } catch (subErr: any) {
            setUploadError(`Fallback Save Error: ${subErr.message}`);
          } finally {
            setUploadProgress(null);
          }
        }, 300);
      } else {
        setUploadError(`Firebase Storage is not enabled or configured in your project: ${err.message}. To upload raw files, please enable Storage in your Firebase Console. Alternatively, use 'Embed Video' to paste a YouTube/Shorts or public video link which requires zero configuration and works 100% for all users!`);
      }
      return;
    }

    let thumbnailUrl = 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80';
    if (thumbnailFile) {
      const thumbRef = ref(storage, `thumbnails/${Date.now()}_${thumbnailFile.name}`);
      try {
        const thumbSnap = await uploadBytesResumable(thumbRef, thumbnailFile);
        thumbnailUrl = await getDownloadURL(thumbSnap.ref);
      } catch (err) {
        console.error("Thumbnail upload failed, using default:", err);
      }
    }

    const uploadTask = uploadBytesResumable(videoRef, videoFile);
    const startTime = Date.now();

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(progress);

        // Performance Calculations (Remaining time & speeds)
        const elapsedSeconds = (Date.now() - startTime) / 1000;
        const currentSpeedBytes = snapshot.bytesTransferred / (elapsedSeconds || 1); // Bytes per second
        setUploadSpeed(`${(currentSpeedBytes / (1024 * 1024)).toFixed(2)} MB/s`);

        const remainingBytes = snapshot.totalBytes - snapshot.bytesTransferred;
        const etaSeconds = remainingBytes / (currentSpeedBytes || 1);
        setRemainingTime(`${etaSeconds.toFixed(0)}s remaining`);
      },
      async (error) => {
        console.warn("Storage upload failed:", error);
        setUploadError(`Firebase Storage Upload Failed: ${error.message}. This usually happens if Firebase Storage is not enabled in your Firebase Console, or if security rules block the upload. Workaround: Use the "Embed Short Video" or "Embed Long Video" tabs to instantly paste a YouTube/Shorts or public MP4 link, which is 100% reliable and requires zero Firebase Storage setup!`);
        setUploadProgress(null);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          await addVideo({
            title,
            description,
            category,
            tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
            creatorName,
            url: downloadUrl,
            videoType: type,
            thumbnailUrl,
            duration: type === 'short' ? '0:30' : '10:00'
          });
          setUploadSuccess(true);
          resetForm();
        } catch (err: any) {
          setUploadError(`Firestore Save Error: ${err.message}`);
        } finally {
          setUploadProgress(null);
        }
      }
    );
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setTagsInput('');
    setEmbedCode('');
    setAdHtmlCode('');
    setVideoFile(null);
    setThumbnailFile(null);
    setRemainingTime('');
    setUploadSpeed('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <AnimatePresence mode="wait">
        {!isAdmin ? (
          /* Password Authentication Protection Panel */
          <motion.div
            key="lock"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`max-w-md mx-auto rounded-3xl glass-effect p-8 border border-white/10 flex flex-col items-center space-y-6 text-center ${
              shouldShake ? 'animate-bounce' : ''
            }`}
          >
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">Platform Administration</h2>
              <p className="text-xs text-gray-500">Provide the master password to access video uploading, campaign managers, and content modification dashboards.</p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="w-full space-y-4">
              <input
                type="password"
                placeholder="Enter password (87654321)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-center py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:opacity-90 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-indigo-500/15 cursor-pointer"
              >
                Access Dashboard
              </button>
            </form>

            {!user && (
              <div className="text-[11px] text-indigo-300 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-4 leading-relaxed text-center font-medium">
                💡 <strong>Live Mode Tip:</strong> For your videos to save globally and show up for all visitors, please sign in with Google on the <strong>Profile</strong> tab first before entering the password!
              </div>
            )}

            {authError && (
              <div className="text-rose-500 text-xs flex items-center gap-1.5 font-semibold">
                <AlertCircle className="w-4 h-4" />
                <span>{authError}</span>
              </div>
            )}
          </motion.div>
        ) : (
          /* Main Admin Console Panels */
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-8"
          >
            {/* Header console panel */}
            <div className="rounded-3xl bg-slate-950 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border border-white/5">
              <div>
                <h1 className="text-xl font-bold text-white">Administrator Console</h1>
                <p className="text-gray-500 text-xs">Manage active video feeds, campaigns, and storage configurations.</p>
              </div>
              <button
                onClick={logout}
                className="px-4 py-2 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Exit Console
              </button>
            </div>

            {/* Storage Persistence Advisory Banner */}
            {isLocalMode ? (
              <div className="rounded-3xl bg-amber-500/10 border border-amber-500/20 p-6 flex flex-col md:flex-row items-start justify-between gap-6">
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-amber-400 font-bold text-sm flex items-center gap-2">
                    <Globe className="w-4 h-4 animate-pulse text-amber-500" />
                    Offline Sandbox Mode Active (Local-Only Storage)
                  </h3>
                  <p className="text-gray-400 text-xs leading-relaxed max-w-2xl">
                    You logged in using the admin password without signing into a Google/Firebase account first. 
                    Any videos or campaign scripts you upload in this state are stored <strong>only in this browser's local cache (IndexedDB & LocalStorage)</strong>. 
                    They will <strong>not be visible</strong> to other users or devices, and will disappear if you clear your browser data.
                  </p>
                </div>
                <div className="text-[11px] leading-relaxed text-gray-400 border-l border-white/5 pl-4 max-w-xs space-y-1 shrink-0 font-medium">
                  <p className="text-amber-300 font-bold">💡 To upload to the Live Global Website:</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-gray-500">
                    <li>Exit this console using the button above.</li>
                    <li>Go to the <span className="text-indigo-400 font-bold">Profile</span> tab.</li>
                    <li>Sign in with your <span className="text-indigo-400 font-bold">Google Account</span> first.</li>
                    <li>Return here and enter the admin password.</li>
                  </ol>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-emerald-500/10 border border-emerald-500/20 p-5 flex items-start gap-3.5">
                <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <h3 className="text-emerald-400 font-bold text-sm">
                    Live Cloud Sync Connected
                  </h3>
                  <p className="text-gray-400 text-xs leading-relaxed">
                    Connected to the live global Firestore database. Videos embedded or uploaded successfully will be visible to 100% of your website visitors across all devices, permanently!
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Left Form controls side */}
              <div className="md:col-span-2 space-y-6">
                <div className="rounded-3xl glass-effect p-6 border border-white/10 space-y-6">
                  {/* Selector tabs */}
                  <div className="flex flex-wrap border-b border-white/5 pb-2 gap-2">
                    <button
                      onClick={() => { setActiveFormTab('upload_long'); resetForm(); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeFormTab === 'upload_long' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Long Video
                    </button>
                    <button
                      onClick={() => { setActiveFormTab('upload_short'); resetForm(); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeFormTab === 'upload_short' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Short Video
                    </button>
                    <button
                      onClick={() => { setActiveFormTab('embed_long'); resetForm(); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeFormTab === 'embed_long' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Embed Long Video
                    </button>
                    <button
                      onClick={() => { setActiveFormTab('embed_short'); resetForm(); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeFormTab === 'embed_short' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Embed Short Video
                    </button>
                    <button
                      onClick={() => { setActiveFormTab('ads_paste'); resetForm(); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeFormTab === 'ads_paste' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Campaign Codes
                    </button>
                  </div>

                  <form onSubmit={handleUploadSubmit} className="space-y-4">
                    {activeFormTab !== 'ads_paste' ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] text-gray-400 font-bold">Video Title</label>
                            <input
                              type="text"
                              required
                              placeholder="Amazing cinematic shot..."
                              value={title}
                              onChange={(e) => setTitle(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-gray-400 font-bold">Category</label>
                            <select
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              className="w-full bg-slate-900 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white outline-none"
                            >
                              <option>Entertainment</option>
                              <option>Music</option>
                              <option>Tech & Coding</option>
                              <option>Lifestyle</option>
                              <option>Trending</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] text-gray-400 font-bold">Description</label>
                          <textarea
                            rows={3}
                            placeholder="Add beautiful context about the video..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white outline-none resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] text-gray-400 font-bold">Creator Name</label>
                            <input
                              type="text"
                              placeholder="Creator"
                              value={creatorName}
                              onChange={(e) => setCreatorName(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-gray-400 font-bold">Tags (Comma separated)</label>
                            <input
                              type="text"
                              placeholder="cinematic, vlog, tech"
                              value={tagsInput}
                              onChange={(e) => setTagsInput(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white outline-none"
                            />
                          </div>
                        </div>

                        {activeFormTab === 'embed_long' || activeFormTab === 'embed_short' ? (
                          <div className="space-y-1">
                            <label className="text-[11px] text-gray-400 font-bold">YouTube / Embed Link</label>
                            <input
                              type="text"
                              required
                              placeholder={activeFormTab === 'embed_short' ? "https://www.youtube.com/shorts/..." : "https://www.youtube.com/watch?v=..."}
                              value={embedCode}
                              onChange={(e) => setEmbedCode(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white outline-none"
                            />
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Drag and Drop Video */}
                            <div className="space-y-1">
                              <label className="text-[11px] text-gray-400 font-bold">Select Video File</label>
                              <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDrop(e, 'video')}
                                className="border border-dashed border-white/15 bg-white/5 hover:bg-white/10 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition"
                                onClick={() => document.getElementById('video_inp')?.click()}
                              >
                                <UploadCloud className="w-6 h-6 text-indigo-400" />
                                <span className="text-[10px] text-gray-400 font-medium block mt-1 truncate max-w-[150px]">
                                  {videoFile ? videoFile.name : 'Drag video file or Click'}
                                </span>
                                <input
                                  type="file"
                                  id="video_inp"
                                  accept="video/*"
                                  className="hidden"
                                  onChange={(e) => e.target.files?.[0] && setVideoFile(e.target.files[0])}
                                />
                              </div>
                            </div>

                            {/* Optional Thumbnail */}
                            <div className="space-y-1">
                              <label className="text-[11px] text-gray-400 font-bold">Select Thumbnail (Optional)</label>
                              <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDrop(e, 'thumbnail')}
                                className="border border-dashed border-white/15 bg-white/5 hover:bg-white/10 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition"
                                onClick={() => document.getElementById('thumb_inp')?.click()}
                              >
                                <UploadCloud className="w-6 h-6 text-purple-400" />
                                <span className="text-[10px] text-gray-400 font-medium block mt-1 truncate max-w-[150px]">
                                  {thumbnailFile ? thumbnailFile.name : 'Drag image thumbnail or Click'}
                                </span>
                                <input
                                  type="file"
                                  id="thumb_inp"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => e.target.files?.[0] && setThumbnailFile(e.target.files[0])}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="space-y-2">
                        <label className="text-[11px] text-gray-400 font-bold">Paste Raw Advertisement Script (HTML/JS)</label>
                        <textarea
                          rows={6}
                          required
                          placeholder="<div class='ad'>Shop now!</div>"
                          value={adHtmlCode}
                          onChange={(e) => setAdHtmlCode(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none resize-none"
                        />
                      </div>
                    )}

                    {/* Progress Monitor HUD */}
                    {uploadProgress !== null && (
                      <div className="border border-indigo-500/20 bg-indigo-500/5 rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-400">
                          <span>Uploading File Stream...</span>
                          <span>{uploadProgress.toFixed(0)}%</span>
                        </div>
                        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${uploadProgress}%` }} />
                        </div>
                        <div className="flex justify-between text-[9px] text-gray-500">
                          <span>Speed: {uploadSpeed}</span>
                          <span>Remaining: {remainingTime}</span>
                        </div>
                      </div>
                    )}

                    {/* Button actions */}
                    <div className="flex gap-3 justify-end pt-2">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Publish Upload
                      </button>
                    </div>

                    {/* Feedbacks alerts */}
                    {uploadSuccess && (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 shrink-0" />
                        <span>Content published successfully! Real-time listeners have pushed updates to all clients instantly.</span>
                      </div>
                    )}

                    {uploadError && (
                      <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{uploadError}</span>
                      </div>
                    )}
                  </form>
                </div>
              </div>

              {/* Right Side Video Manager list */}
              <div className="space-y-4">
                <h3 className="font-bold text-base text-white">Interactive Feed Manager</h3>
                <p className="text-xs text-gray-500">View and instantaneously delete any uploaded short/long clip from database storage.</p>

                <div className="space-y-3 max-h-[500px] overflow-y-auto no-scrollbar">
                  {videos.length === 0 ? (
                    <div className="text-center py-10 text-gray-500 text-xs bg-white/5 rounded-2xl border border-white/5">
                      No video items found.
                    </div>
                  ) : (
                    videos.map((vid) => (
                      <div
                        key={vid.id}
                        className="rounded-2xl bg-white/[0.03] border border-white/5 p-3 flex items-center gap-3 justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={vid.thumbnailUrl}
                            alt={vid.title}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                          <div className="text-[11px] max-w-[120px]">
                            <p className="font-bold text-white truncate">{vid.title}</p>
                            <span className="text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded text-[8px] uppercase">
                              {vid.videoType}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (confirm(`Delete video "${vid.title}" completely?`)) {
                              deleteVideo(vid.id);
                            }
                          }}
                          className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg text-xs transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
