import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, getDocs, deleteDoc, doc, updateDoc, query, orderBy, limit, collectionGroup, getDoc, where } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Trash2, ShieldAlert, Video, Users, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SHA1 from 'crypto-js/sha1'; 

const AdminPanel = () => {
  const [user, loading] = useAuthState(auth);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('users');
  const navigate = useNavigate();

  // Data State
  const [usersList, setUsersList] = useState([]);
  const [videosList, setVideosList] = useState([]);
  const [commentsList, setCommentsList] = useState([]);

  // --- CLOUDINARY CONFIGURATION ---
  // ⚠️ REPLACE THESE WITH YOUR REAL KEYS OR DELETE WON'T CLEAN UP STORAGE
  const CLOUD_NAME = "dfrle1sve"; 
  const API_KEY = "721444967192421";     
  const API_SECRET = "9yNQCk3WRCFjHUjG_rpUGbefhhc"; 

  useEffect(() => {
    if (loading) return;
    if (!user) return navigate('/login');
    checkAdminStatus();
  }, [user, loading]);

  const checkAdminStatus = async () => {
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists() && userDoc.data().role === 'admin') {
      setIsAdmin(true);
      fetchAllData();
    } else {
      alert("Access Denied: You are not an admin.");
      navigate('/');
    }
  };

  const fetchAllData = async () => {
    try {
      // 1. Fetch Users
      const usersSnap = await getDocs(collection(db, "users"));
      // FIX: Spread data first, then overwrite with ID to ensure 'id' is never null
      setUsersList(usersSnap.docs.map(d => ({ ...d.data(), id: d.id })));

      // 2. Fetch Videos (Newest First)
      const videosSnap = await getDocs(query(collection(db, "videos"), orderBy("createdAt", "desc"), limit(50)));
      setVideosList(videosSnap.docs.map(d => ({ ...d.data(), id: d.id })));

      // 3. Fetch Recent Comments
      const commentsSnap = await getDocs(query(collectionGroup(db, 'comments'), orderBy('createdAt', 'desc'), limit(50)));
      setCommentsList(commentsSnap.docs.map(d => ({ ...d.data(), id: d.id, ref: d.ref })));
      
    } catch (error) {
      console.error("Error fetching admin data:", error);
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
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/destroy`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      console.log("Cloudinary Delete Result:", data);
    } catch (error) {
      console.error("Admin failed to delete from Cloudinary:", error);
    }
  };

  // --- ACTIONS ---

  const handleSuspend = async (userId, days) => {
    const suspensionDate = new Date();
    suspensionDate.setDate(suspensionDate.getDate() + days); 

    await updateDoc(doc(db, "users", userId), {
      suspendedUntil: suspensionDate,
      isBanned: false
    });
    alert(`User suspended for ${days} days.`);
    fetchAllData(); 
  };

  const handleBan = async (userId) => {
    if(!window.confirm("Ban this user permanently?")) return;
    await updateDoc(doc(db, "users", userId), {
      isBanned: true
    });
    fetchAllData();
  };

  const handleUnsuspend = async (userId) => {
    await updateDoc(doc(db, "users", userId), {
      suspendedUntil: null,
      isBanned: false
    });
    alert("User access restored.");
    fetchAllData();
  };

  // --- DELETE VIDEO (Safe Version) ---
  const handleDeleteVideo = async (videoId, publicId) => {
    console.log("Attempting delete for ID:", videoId); // Debug Log

    // Safety Check: ID must be a valid string
    if (!videoId || typeof videoId !== 'string') {
      alert("Error: Cannot delete because Video ID is missing.");
      return;
    }

    if(!window.confirm("Delete this video? This cannot be undone.")) return;
    
    try {
      // 1. Try deleting from Cloudinary (Don't crash if it fails)
      if (publicId) {
          await deleteFromCloudinary(publicId);
      } else {
          console.log("No public_id found, skipping Cloudinary delete.");
      }

      // 2. Delete from Firebase
      await deleteDoc(doc(db, "videos", videoId));
      
      // 3. Update UI
      setVideosList(prev => prev.filter(v => v.id !== videoId));
      
    } catch (error) {
      console.error("Error deleting video:", error);
      alert("Failed to delete video. Check console.");
    }
  };

  const handleDeleteComment = async (commentRef, commentId) => {
    if(!window.confirm("Delete this comment?")) return;
    await deleteDoc(commentRef); 
    setCommentsList(prev => prev.filter(c => c.id !== commentId));
  };

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10 pb-20 overflow-y-auto">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <ShieldAlert size={40} className="text-red-500" />
          <h1 className="text-3xl font-bold">Admin Enforcement</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-zinc-800 pb-4">
          <button onClick={() => setActiveTab('users')} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${activeTab === 'users' ? 'bg-zinc-800 text-cyan-400' : 'text-zinc-500'}`}>
            <Users size={20}/> User Management
          </button>
          <button onClick={() => setActiveTab('videos')} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${activeTab === 'videos' ? 'bg-zinc-800 text-cyan-400' : 'text-zinc-500'}`}>
            <Video size={20}/> Reported Videos
          </button>
          <button onClick={() => setActiveTab('comments')} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${activeTab === 'comments' ? 'bg-zinc-800 text-cyan-400' : 'text-zinc-500'}`}>
            <MessageSquare size={20}/> Monitor Comments
          </button>
        </div>

        {/* --- USERS TAB --- */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            {usersList.map(u => (
              <div key={u.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-zinc-700 overflow-hidden">
                    {u.photoURL ? <img src={u.photoURL} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-cyan-900"/>}
                  </div>
                  <div>
                    <h3 className="font-bold text-white flex items-center gap-2">
                      {u.nickname || u.email} 
                      {u.role === 'admin' && <span className="text-xs bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded">ADMIN</span>}
                    </h3>
                    <p className="text-xs text-zinc-500">ID: {u.id}</p>
                    {u.isBanned && <span className="text-xs text-red-500 font-bold">⛔ BANNED PERMANENTLY</span>}
                    {u.suspendedUntil && !u.isBanned && <span className="text-xs text-orange-500 font-bold">⚠️ Suspended until {u.suspendedUntil.toDate().toLocaleDateString()}</span>}
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  {u.role !== 'admin' && (
                    <>
                      <button onClick={() => handleSuspend(u.id, 1)} className="px-3 py-1 bg-orange-500/10 text-orange-500 border border-orange-500/50 rounded text-xs hover:bg-orange-500 hover:text-white">24h Suspend</button>
                      <button onClick={() => handleSuspend(u.id, 7)} className="px-3 py-1 bg-orange-500/10 text-orange-500 border border-orange-500/50 rounded text-xs hover:bg-orange-500 hover:text-white">7d Suspend</button>
                      <button onClick={() => handleBan(u.id)} className="px-3 py-1 bg-red-500/10 text-red-500 border border-red-500/50 rounded text-xs hover:bg-red-500 hover:text-white">Ban Perma</button>
                      {(u.suspendedUntil || u.isBanned) && (
                         <button onClick={() => handleUnsuspend(u.id)} className="px-3 py-1 bg-green-500/10 text-green-500 border border-green-500/50 rounded text-xs hover:bg-green-500 hover:text-white">Unsuspend</button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- VIDEOS TAB --- */}
        {activeTab === 'videos' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {videosList.map(v => (
              <div key={v.id} className="relative group bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800">
                <video src={v.url} className="w-full h-40 object-cover opacity-50 group-hover:opacity-100 transition-opacity" />
                <div className="p-3">
                  <p className="font-bold text-sm truncate">{v.description}</p>
                  <p className="text-xs text-zinc-500">by {v.username}</p>
                  
                  {/* --- DELETE BUTTON (FIXED) --- */}
                  <button 
                    onClick={() => handleDeleteVideo(v.id, v.public_id)}
                    className="mt-3 w-full flex items-center justify-center gap-2 bg-red-500/10 text-red-500 py-2 rounded text-xs hover:bg-red-600 hover:text-white transition-all"
                  >
                    <Trash2 size={14} /> Delete Video
                  </button>
                  
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- COMMENTS TAB --- */}
        {activeTab === 'comments' && (
          <div className="space-y-2">
            {commentsList.map(c => (
              <div key={c.id} className="bg-zinc-900 p-4 rounded-lg flex justify-between items-center gap-4">
                <div>
                   <p className="text-sm text-white">"{c.text}"</p>
                   <p className="text-xs text-zinc-500 mt-1">by {c.username} • {c.createdAt?.toDate().toLocaleDateString()}</p>
                </div>
                <button 
                  onClick={() => handleDeleteComment(c.ref, c.id)}
                  className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded transition-all"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {commentsList.length === 0 && <p className="text-zinc-500">No recent comments found. (Check console for Index Error)</p>}
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminPanel;