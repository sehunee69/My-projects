import React from 'react';
import { Play } from 'lucide-react';
import { signInWithGoogle } from '../firebase'; 

const Login = () => {
  return (
    <div className="h-screen w-full bg-black flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background Decor (Optional Gradient blobs) */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-900/30 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-900/30 rounded-full blur-[100px] pointer-events-none" />

      <div className="z-10 flex flex-col items-center gap-8 max-w-md w-full">
        {/* Logo Animation */}
        <div className="bg-zinc-900 p-6 rounded-3xl shadow-2xl border border-zinc-800 animate-in zoom-in duration-500">
          <Play size={48} className="text-white fill-white" />
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white tracking-tight">DCISMedia</h1>
          <p className="text-zinc-400">Watch, Share, and Connect with your campus friends.</p>
        </div>

        {/* Login Button */}
        <button 
          onClick={signInWithGoogle}
          className="w-full bg-white text-black font-bold text-lg py-4 rounded-xl hover:scale-105 active:scale-95 transition flex items-center justify-center gap-3 shadow-xl hover:shadow-white/20"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
          Continue with Google
        </button>
        
        <p className="text-zinc-600 text-xs text-center mt-8">
          By continuing, you agree to the Department Guidelines.
        </p>
      </div>
    </div>
  );
};

export default Login;