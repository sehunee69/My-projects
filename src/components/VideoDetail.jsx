import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { X, Loader2 } from 'lucide-react';
import VideoCard from './VideoCard';
import CommentsSidebar from './CommentsSidebar';

const VideoDetail = ({ videos }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [isMuted, setIsMuted] = useState(false); // Local mute state for this view

  // Find the specific video from the passed list
  const video = videos.find(v => v.id === id);

  if (!video) {
    return (
      <div className="h-screen w-full bg-black flex items-center justify-center text-white">
        <Loader2 className="animate-spin text-cyan-500 mr-2" /> Loading video...
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full bg-black flex justify-center overflow-hidden">
      
      {/* CLOSE BUTTON (Top Left) */}
      <button 
        onClick={() => navigate(-1)} // Go back to previous page
        className="absolute top-6 left-6 z-50 p-3 bg-gray-800/50 rounded-full text-white hover:bg-gray-700 backdrop-blur-md transition-all group"
      >
        <X size={24} className="group-hover:scale-110 transition-transform"/>
      </button>

      {/* MAIN LAYOUT: Video + Sidebar */}
      <div className={`flex w-full max-w-6xl h-full transition-all duration-500 ease-in-out ${activeCommentId ? 'justify-start' : 'justify-center'}`}>
        
        {/* VIDEO AREA */}
        <div className={`h-full flex items-center justify-center transition-all duration-500 ${activeCommentId ? 'w-full md:w-2/3 border-r border-zinc-800' : 'w-full'}`}>
          <VideoCard 
            data={video} 
            isActive={true} // Always active since it's the only video
            onCommentClick={() => setActiveCommentId(activeCommentId ? null : video.id)}
            isMuted={isMuted}
            setIsMuted={setIsMuted}
          />
        </div>

        {/* COMMENT SIDEBAR (Sliding) */}
        <div className={`
           fixed inset-y-0 right-0 z-40 bg-zinc-900 border-l border-zinc-800
           transition-transform duration-300 ease-in-out
           ${activeCommentId ? 'translate-x-0 w-full md:w-[400px]' : 'translate-x-full w-0'}
           md:static md:h-full
        `}>
           {activeCommentId && (
             <CommentsSidebar 
               videoId={activeCommentId} 
               onClose={() => setActiveCommentId(null)} 
             />
           )}
        </div>

      </div>
    </div>
  );
};

export default VideoDetail;