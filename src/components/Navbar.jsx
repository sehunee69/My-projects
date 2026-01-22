import React, { useState, useEffect } from 'react';
import { Home, Upload, LogOut, Compass, User, ShieldCheck } from 'lucide-react'; // 1. Import Shield Icon
import { Link, useLocation } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore'; // 2. Import Firestore tools
import { auth, db } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

const Navbar = () => {
  const location = useLocation();
  const [user] = useAuthState(auth); // 3. Get current user
  const [isAdmin, setIsAdmin] = useState(false); // 4. State for admin status
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // 5. CHECK IF USER IS ADMIN
  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
          setIsAdmin(true);
        }
      }
    };
    checkAdmin();
  }, [user]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  const activeStyle = "bg-gradient-to-r from-cyan-400 from-10% to-blue-700 to-90% text-white shadow-lg shadow-cyan-500/20";
  const inactiveStyle = "bg-gray-800 text-gray-400 hover:text-white hover:bg-gradient-to-r hover:from-cyan-400 hover:from-10% hover:to-blue-700 hover:to-90%";

  return (
    <>
      <div className="h-screen w-16 md:w-64 bg-gray-900 text-white flex flex-col p-2 md:p-4 border-r border-gray-800 sticky top-0 z-50">
        
        <div className="mb-8 px-2 md:px-4 hidden md:block">
          <h1 className="text-2xl font-bold tracking-tight text-cyan-400">DCISMedia</h1>
        </div>

        <nav className="flex flex-col gap-4 space-y-2 flex-1">
          
          <Link to="/" className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all hover:scale-105 ${location.pathname === '/' ? activeStyle : inactiveStyle}`}>
            <Home size={24} />
            <span className="font-semibold text-lg hidden md:block">For You</span>
          </Link>

          <Link to="/explore" className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all hover:scale-105 ${location.pathname === '/explore' ? activeStyle : inactiveStyle}`}>
            <Compass size={24} />
            <span className="font-semibold text-lg hidden md:block">Explore</span>
          </Link>

          <Link to="/upload" className={`group flex items-center gap-3 w-full p-3 rounded-xl transition-all hover:scale-105 ${location.pathname === '/upload' ? activeStyle : inactiveStyle}`}>
            <Upload size={24} className="transition-colors" />
            <span className="font-semibold text-lg hidden md:block">Upload</span>
          </Link>

          {/* 6. ADMIN BUTTON (Only shows if isAdmin is true) */}
          {isAdmin && (
            <Link to="/admin" className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all hover:scale-105 ${location.pathname === '/admin' ? activeStyle : inactiveStyle}`}>
              <ShieldCheck size={24} className="text-red-400" />
              <span className="font-semibold text-lg hidden md:block text-red-400">Admin Panel</span>
            </Link>
          )}

        </nav>

        <div className="mt-auto flex flex-col gap-4">
          <Link to="/profile" className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all hover:scale-105 ${location.pathname === '/profile' ? activeStyle : inactiveStyle}`}>
            <User size={24} />
            <span className="font-semibold text-lg hidden md:block">Profile</span>
          </Link>

          <button 
            onClick={() => setShowLogoutConfirm(true)} 
            className={`group flex items-center gap-3 w-full p-3 rounded-xl transition-all hover:scale-105 bg-gray-800 text-gray-400 hover:bg-gradient-to-r hover:from-red-500 hover:to-red-700 hover:text-white`}
          >
            <LogOut size={24} />
            <span className="font-semibold text-lg hidden md:block">Logout</span>
          </button>
        </div>
      </div>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-gray-900 border border-gray-800 p-6 rounded-2xl shadow-2xl w-[90%] max-w-sm text-center">
            <h3 className="text-xl font-bold text-white mb-2">Sign Out?</h3>
            <p className="text-gray-400 mb-6">Are you sure you want to leave DCISMedia?</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowLogoutConfirm(false)} className="px-5 py-2 rounded-xl bg-gray-800 text-white font-semibold hover:bg-gray-700 transition-colors">Cancel</button>
              <button onClick={handleLogout} className="px-5 py-2 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shadow-lg shadow-red-900/20 transition-all">Yes, Logout</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;