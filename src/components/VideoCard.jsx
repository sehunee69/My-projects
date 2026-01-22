import React, { useState, useRef, useEffect } from 'react';
import { Heart, MessageCircle, Share2, Disc, Volume2, VolumeX, Play } from 'lucide-react'; // Removed Trash2
import { doc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore"; // Removed deleteDoc
import { db, auth } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

const VideoCard = ({ data, isActive, onCommentClick, isMuted, setIsMuted }) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [user] = useAuthState(auth);

  // Progress State
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const isLiked = data.likes?.includes(user?.uid);
  const likeCount = data.likes ? data.likes.length : 0;

  // --- EFFECT 1: Handle Scrolling & Race Conditions ---
  useEffect(() => {
    let ignore = false;

    if (isActive) {
      videoRef.current.currentTime = 0;
      videoRef.current.muted = isMuted;

      const playPromise = videoRef.current.play();

      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (ignore) {
              videoRef.current.pause();
            } else {
              setIsPlaying(true);
            }
          })
          .catch((error) => {
             if (!ignore) setIsPlaying(false);
          });
      }
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }

    return () => {
      ignore = true;
    };
  }, [isActive]); 

  // --- EFFECT 2: Handle Mute Toggle ---
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // --- Toggle Play/Pause on Click ---
  const togglePlay = () => {
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };

  // --- Time & Seek Handlers ---
  const handleTimeUpdate = () => {
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    setDuration(videoRef.current.duration);
  };

  const handleSeek = (e) => {
    e.stopPropagation(); 
    const progressBar = e.currentTarget;
    const rect = progressBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = clickX / width;
    
    const newTime = percentage * duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const formatTime = (timeInSeconds) => {
    if (!timeInSeconds) return "0:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // --- Database Actions ---
  const handleLike = async () => {
    if (!user) return alert("Please login to like!");
    const videoRef = doc(db, "videos", String(data.id));
    if (isLiked) await updateDoc(videoRef, { likes: arrayRemove(user.uid) });
    else await updateDoc(videoRef, { likes: arrayUnion(user.uid) });
  };

  // REMOVED: handleDelete function

  return (
    <div className="flex flex-row items-end justify-center h-full md:h-[calc(100vh-2rem)] snap-center shrink-0 w-full md:w-auto gap-4 p-2">
      
      {/* 1. THE VIDEO CONTAINER */}
      <div className="relative w-full md:w-[350px] h-full rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-2xl group">
        <video
          ref={videoRef}
          src={data.url}
          className="w-full h-full object-cover cursor-pointer"
          loop
          playsInline
          onClick={togglePlay}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
        />

        {/* Center Play Overlay */}
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none z-20">
            <div className="bg-black/40 p-4 rounded-full backdrop-blur-sm">
              <Play size={48} fill="white" className="text-white ml-1" />
            </div>
          </div>
        )}

        {/* Volume Button */}
        <button 
          onClick={toggleMute}
          className="absolute top-4 right-4 z-30 p-2 bg-black/40 rounded-full text-white/80 hover:bg-black/60 hover:text-white transition backdrop-blur-sm"
        >
          {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>

        {/* Bottom Info Gradient + Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-30">
          
          <h3 className="text-white font-bold text-lg mb-1">@{data.username}</h3>
          <p className="text-white/90 text-sm leading-snug mb-3">{data.description}</p>

          {/* Progress Bar Section */}
          <div className="flex items-center gap-3 w-full">
            <div 
              className="relative flex-1 h-1 bg-white/20 rounded-full cursor-pointer group/bar hover:h-2 transition-all"
              onClick={handleSeek}
            >
              <div 
                className="absolute top-0 left-0 h-full bg-cyan-400 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
              <div 
                className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover/bar:opacity-100 transition-opacity shadow-sm"
                style={{ left: `${progressPercent}%` }}
              />
            </div>
            <div className="text-[10px] font-medium text-gray-300 w-16 text-right tabular-nums">
              {formatTime(currentTime)}/{formatTime(duration)}
            </div>
          </div>

        </div>
      </div>

      {/* 2. THE ACTION SIDEBAR */}
      <div className="flex flex-col gap-6 items-center justify-end pb-8 min-w-[50px]">
        <div className="w-10 h-10 rounded-full bg-zinc-700 border border-zinc-600 mb-2 overflow-hidden">
           {data.userPhoto ? (
             <img src={data.userPhoto} alt="User" className="w-full h-full object-cover" />
           ) : (
             <div className="w-full h-full flex items-center justify-center text-xs font-bold text-zinc-400">?</div>
           )}
        </div>

        <div onClick={handleLike} className="flex flex-col items-center gap-1 group cursor-pointer">
          <div className="p-3 bg-zinc-800 rounded-full hover:bg-zinc-700 transition">
            <Heart size={24} className={`transition ${isLiked ? 'fill-red-500 text-red-500' : 'text-white'}`} />
          </div>
          <span className="text-white text-xs font-bold">{likeCount}</span>
        </div>

        <div onClick={() => onCommentClick(data.id)} className="flex flex-col items-center gap-1 group cursor-pointer">
           <div className="p-3 bg-zinc-800 rounded-full hover:bg-zinc-700 transition">
            <MessageCircle size={24} className="text-white group-hover:text-blue-400 transition" />
          </div>
          <span className="text-white text-xs font-bold">Chat</span>
        </div>

        <div className="flex flex-col items-center gap-1 group cursor-pointer">
           <div className="p-3 bg-zinc-800 rounded-full hover:bg-zinc-700 transition">
            <Share2 size={24} className="text-white group-hover:text-green-400 transition" />
          </div>
          <span className="text-white text-xs font-bold">Share</span>
        </div>

        {/* REMOVED: Delete Button JSX Block was here */}

        <div className={`mt-2 bg-zinc-900 rounded-full border-4 border-zinc-800 p-2 ${isPlaying ? 'animate-spin-slow' : ''}`}>
            <Disc size={20} className="text-zinc-400" />
        </div>
      </div>

    </div>
  );
};

export default VideoCard;