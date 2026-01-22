import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { deleteUser } from 'firebase/auth'; 
import { Trash2, Heart, Grid, AlertTriangle } from 'lucide-react'; 
import { Link } from 'react-router-dom';
import SHA1 from 'crypto-js/sha1'; // 1. Import SHA1    

const Profile = () => {
  const [user] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState('videos');
  const [myVideos, setMyVideos] = useState([]);
  const [likedVideos, setLikedVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- CLOUDINARY CONFIGURATION ---
  // In a real production app, put these in a .env file!
  const CLOUD_NAME = "dfrle1sve"; 
  const API_KEY = "721444967192421";     
  const API_SECRET = "9yNQCk3WRCFjHUjG_rpUGbefhhc"; 

  // Stats
  const totalLikes = myVideos.reduce((acc, video) => acc + (video.likes?.length || 0), 0);

  useEffect(() => {
    if (!user) return;
    fetchVideos();
  }, [user]);

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const videosRef = collection(db, 'videos');
      
      const myQuery = query(videosRef, where("userId", "==", user.uid));
      const mySnapshot = await getDocs(myQuery);
      setMyVideos(mySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const likedQuery = query(videosRef, where("likes", "array-contains", user.uid));
      const likedSnapshot = await getDocs(likedQuery);
      setLikedVideos(likedSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- HELPER: DELETE FROM CLOUDINARY ---
  const deleteFromCloudinary = async (publicId) => {
    if (!publicId) return;

    const timestamp = new Date().getTime();
    const stringToSign = `public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`;
    const signature = SHA1(stringToSign).toString();

    const formData = new FormData();
    formData.append("public_id", publicId);
    formData.append("signature", signature);
    formData.append("api_key", API_KEY);
    formData.append("timestamp", timestamp);
    formData.append("resource_type", "video");

    try {
      await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/destroy`, {
        method: 'POST',
        body: formData
      });
      console.log("Deleted from Cloudinary:", publicId);
    } catch (error) {
      console.error("Failed to delete from Cloudinary:", error);
    }
  };

  // --- MAIN DELETE VIDEO HANDLER ---
  const handleDeleteVideo = async (e, videoId, publicId) => {
    e.preventDefault(); 
    e.stopPropagation();
    
    if (window.confirm("Delete this video permanently?")) {
      try {
        // 1. Delete from Cloudinary (Free up space)
        if (publicId) {
          await deleteFromCloudinary(publicId);
        } else {
          console.log("No public_id found, skipping Cloudinary delete.");
        }

        // 2. Delete from Firebase (Remove from app)
        await deleteDoc(doc(db, "videos", videoId));
        
        // 3. Update UI
        setMyVideos(prev => prev.filter(v => v.id !== videoId));
      
      } catch (error) {
        console.error("Error deleting video:", error);
        alert("Error deleting video.");
      }
    }
  };

  const handleDeleteAccount = async () => {
    const confirmDelete = window.confirm(
      "WARNING: This will permanently delete your account and ALL your videos.\n\nAre you sure?"
    );

    if (!confirmDelete) return;

    try {
      setLoading(true);
      const videosRef = collection(db, 'videos');
      const q = query(videosRef, where("userId", "==", user.uid));
      const snapshot = await getDocs(q);
      
      // Delete all videos from Cloudinary AND Firebase
      const deletePromises = snapshot.docs.map(async (videoDoc) => {
        const data = videoDoc.data();
        if (data.public_id) await deleteFromCloudinary(data.public_id); // Delete file
        return deleteDoc(doc(db, "videos", videoDoc.id)); // Delete doc
      });

      await Promise.all(deletePromises);
      await deleteUser(user);
    } catch (error) {
      console.error("Error deleting account:", error);
      if (error.code === 'auth/requires-recent-login') {
        alert("Security: Please Log Out and Log In again before deleting your account.");
      } else {
        alert("Failed to delete account. See console for details.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="text-white p-10">Please login.</div>;

  return (
    <div className="flex-1 h-full overflow-y-auto bg-black p-4 md:p-8 relative">
      
      {/* DELETE ACCOUNT BUTTON */}
      <button 
        onClick={handleDeleteAccount}
        className="absolute top-4 right-4 md:top-8 md:right-8 flex items-center gap-2 px-3 py-2 bg-red-500/10 text-red-500 border border-red-500/50 rounded-lg text-xs md:text-sm font-semibold hover:bg-red-500 hover:text-white transition-all z-10"
        title="Delete Account"
      >
        <AlertTriangle size={16} />
        <span className="hidden md:inline">Delete Account</span>
      </button>

      {/* Profile Header */}
      <div className="flex flex-col items-center justify-center mb-8 pt-4">
        <div className="w-24 h-24 rounded-full bg-zinc-800 border-2 border-cyan-500 overflow-hidden mb-4">
          {user.photoURL ? (
            <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-cyan-500">
              {user.displayName?.[0].toUpperCase()}
            </div>
          )}
        </div>
        
        <h1 className="text-2xl font-bold text-white mb-1">{user.displayName}</h1>
        <p className="text-zinc-500 mb-6">@{user.email?.split('@')[0]}</p>

        {/* Stats */}
        <div className="flex gap-8 text-center">
          <div><span className="block text-xl font-bold text-white">{myVideos.length}</span><span className="text-sm text-zinc-400">Videos</span></div>
          <div><span className="block text-xl font-bold text-white">{totalLikes}</span><span className="text-sm text-zinc-400">Likes</span></div>
          <div><span className="block text-xl font-bold text-white">{likedVideos.length}</span><span className="text-sm text-zinc-400">Liked</span></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-center border-b border-zinc-800 mb-6">
        <button onClick={() => setActiveTab('videos')} className={`flex items-center gap-2 px-6 py-3 text-sm font-semibold transition-all ${activeTab === 'videos' ? 'border-b-2 border-cyan-500 text-cyan-400' : 'text-zinc-500 hover:text-white'}`}>
          <Grid size={18} /> My Videos
        </button>
        <button onClick={() => setActiveTab('liked')} className={`flex items-center gap-2 px-6 py-3 text-sm font-semibold transition-all ${activeTab === 'liked' ? 'border-b-2 border-cyan-500 text-cyan-400' : 'text-zinc-500 hover:text-white'}`}>
          <Heart size={18} /> Liked
        </button>
      </div>

      {/* Video Grid */}
      {loading ? (
        <div className="text-center text-zinc-500 mt-10">Loading...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {(activeTab === 'videos' ? myVideos : likedVideos).map((video) => (
            <Link to={`/video/${video.id}`} key={video.id} className="relative group aspect-[9/16] bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 block cursor-pointer">
              <video src={video.url} className="w-full h-full object-cover" muted onMouseEnter={(e) => e.target.play()} onMouseLeave={(e) => { e.target.pause(); e.target.currentTime = 0; }} />
              
              <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs drop-shadow-md">
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M5 3L19 12L5 21V3Z" /></svg> {video.likes?.length || 0}
              </div>

              {activeTab === 'videos' && (
                <button 
                  onClick={(e) => handleDeleteVideo(e, video.id, video.public_id)} 
                  className="absolute top-2 right-2 p-2 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all z-10"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Profile;