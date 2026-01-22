import React, { useState, useRef, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import UploadModal from './components/UploadModal';
import VideoCard from './components/VideoCard';
import Login from './components/Login';
import CommentsSidebar from './components/CommentsSidebar';
import Explore from './components/Explore';
import Profile from './components/Profile';
import VideoDetail from './components/VideoDetail';
import NicknameModal from './components/NicknameModal';
import AdminPanel from './components/AdminPanel'; // 1. IMPORT ADMIN
import { db, auth } from './firebase';
import { collection, query, orderBy, onSnapshot, addDoc, doc, getDoc } from "firebase/firestore"; 
import { useAuthState } from 'react-firebase-hooks/auth';
import { Loader2 } from 'lucide-react';

const Layout = ({ children }) => {
  const location = useLocation();
  const isFullScreenPage = location.pathname.startsWith('/video/') || location.pathname === '/admin'; // Hide Navbar on Admin too
  return (
    <div className="bg-black h-screen w-full flex flex-col md:flex-row text-white overflow-hidden">
      {!isFullScreenPage && <Navbar />}
      {children}
    </div>
  );
};

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [videos, setVideos] = useState([]);
  const [user, loading] = useAuthState(auth);
  const [isMuted, setIsMuted] = useState(true);
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!user) return; 
    const q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbVideos = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      setVideos(dbVideos);
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return; 
    
    // FETCH VIDEOS
    const q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let dbVideos = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));

      // ALGORITHM (For likes and stuff)
      dbVideos.sort((a, b) => {
        const now = new Date().getTime() / 1000; // Current time in seconds
        
        // Calculate Likes
        const likesA = a.likes ? a.likes.length : 0;
        const likesB = b.likes ? b.likes.length : 0;

        // Calculate Age (in hours)
        const ageA = (now - (a.createdAt?.seconds || 0)) / 3600;
        const ageB = (now - (b.createdAt?.seconds || 0)) / 3600;

        // THE BOOST: If video is less than 24h old, give it +3 "invisible" likes for sorting
        const scoreA = likesA + (ageA < 24 ? 3 : 0);
        const scoreB = likesB + (ageB < 24 ? 3 : 0);

        return scoreB - scoreA;
      });
      // ---------------------

      setVideos(dbVideos);
    });
    return () => unsubscribe();
  }, [user]);

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, clientHeight } = containerRef.current;
      const index = Math.round(scrollTop / clientHeight);
      setActiveIndex(index);
    }
  };

  // --- 2. SECURITY CHECK FOR UPLOADS ---
  const handleNewVideo = async (videoData) => {
    // A. Check user status in database
    const userDocRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userDocRef);
    
    if (userSnap.exists()) {
      const userData = userSnap.data();

      // Check 1: Permanent Ban
      if (userData.isBanned) {
        alert("ACCOUNT TERMINATED: You are permanently banned from posting content due to violation of community guidelines.");
        return; // STOP UPLOAD
      }

      // Check 2: Temporary Suspension
      if (userData.suspendedUntil) {
        const suspensionDate = userData.suspendedUntil.toDate();
        const now = new Date();
        if (suspensionDate > now) {
          alert(`ACCOUNT SUSPENDED: You cannot upload videos until ${suspensionDate.toLocaleDateString()} ${suspensionDate.toLocaleTimeString()}.`);
          return; // STOP UPLOAD
        }
      }
    }

    // B. If clean, proceed with upload
    await addDoc(collection(db, "videos"), {
      ...videoData,
      createdAt: new Date(),
      username: user ? user.displayName : "Anonymous",
      userPhoto: user ? user.photoURL : null,
      userId: user ? user.uid : "anon",
      likes: []
    });
  };

  if (loading) return <div className="h-screen bg-black flex items-center justify-center"><Loader2 className="animate-spin text-blue-500" /></div>;
  if (!user) return <Login />;

  return (
    <Router>
      <Layout>
        {showNicknameModal && <NicknameModal user={user} onComplete={() => setShowNicknameModal(false)} />}
        <Routes>
          <Route path="/" element={
            <main className="flex-1 flex h-full relative">
              <div ref={containerRef} onScroll={handleScroll} className="flex-1 h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide" style={{ scrollBehavior: 'smooth' }}>
                {videos.map((video, index) => (
                  <div key={video.id} className="w-full h-full snap-start flex items-center justify-center md:py-4">
                    <VideoCard 
                      data={video} 
                      isActive={activeIndex === index}
                      onCommentClick={(id) => setActiveCommentId(activeCommentId === id ? null : id)}
                      isMuted={isMuted}
                      setIsMuted={setIsMuted}
                    />
                  </div>
                ))}
                <div className="h-20 md:hidden snap-start" /> 
              </div>
              <div className={`fixed inset-x-0 bottom-0 z-50 h-[60vh] bg-zinc-900 border-t border-zinc-800 transition-transform duration-500 ease-in-out ${activeCommentId ? 'translate-y-0' : 'translate-y-full'} md:static md:h-full md:border-t-0 md:border-l md:bg-black md:translate-y-0 md:transition-[width,opacity] ${activeCommentId ? 'md:w-[400px] md:opacity-100' : 'md:w-0 md:opacity-0'} overflow-hidden`}>
                {activeCommentId && <CommentsSidebar videoId={activeCommentId} onClose={() => setActiveCommentId(null)} />}
              </div>
            </main>
          } />
          
          <Route path="/explore" element={<div className="flex-1 h-full bg-black overflow-hidden"><Explore videos={videos} /></div>} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/upload" element={<UploadPageWrapper onUpload={handleNewVideo} />} />
          <Route path="/video/:id" element={<VideoDetail videos={videos} />} />
          
          {/* 3. ADMIN ROUTE */}
          <Route path="/admin" element={<AdminPanel />} />

        </Routes>
      </Layout>
    </Router>
  );
}

function UploadPageWrapper({ onUpload }) {
  const navigate = useNavigate();
  return (
    <div className="flex-1 flex items-center justify-center bg-black/90 z-50">
      <UploadModal isOpen={true} onClose={() => navigate('/')} onUploadSuccess={async (data) => { await onUpload(data); navigate('/'); }} />
    </div>
  );
}