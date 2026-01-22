import React, { useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Loader2 } from 'lucide-react';

const NicknameModal = ({ user, onComplete }) => {
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nickname.trim()) return;

    setLoading(true);
    try {
      // 1. Update the official Firebase Auth Display Name
      // This changes 'user.displayName' across the entire app instantly
      await updateProfile(user, {
        displayName: nickname
      });

      // 2. Create a User Document in Firestore
      // This acts as the "flag" that they have completed setup
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: user.email,
        nickname: nickname, // Store it here too for future reference
        photoURL: user.photoURL,
        createdAt: new Date()
      });

      // 3. Close Modal
      onComplete();
      
    } catch (error) {
      console.error("Error setting nickname:", error);
      alert("Error saving nickname. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-2xl w-[90%] max-w-md text-center">
        
        {/* Icon */}
        <div className="mx-auto w-16 h-16 bg-cyan-500/10 rounded-full flex items-center justify-center mb-6">
          <User size={32} className="text-cyan-400" />
        </div>

        <h2 className="text-2xl font-bold text-white mb-2">Create your Nickname</h2>
        <p className="text-zinc-400 mb-6 text-sm">
          For your safety, please create a unique nickname. This will be displayed on your profile instead of your real name.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input 
            type="text" 
            placeholder="e.g. CyberNinja2077" 
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full bg-black border border-zinc-700 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all placeholder:text-zinc-600"
            maxLength={15}
            required
          />

          <button 
            type="submit" 
            disabled={loading || !nickname.trim()}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold py-3 rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="animate-spin" /> : "Start Exploring"}
          </button>
        </form>

      </div>
    </div>
  );
};

export default NicknameModal;