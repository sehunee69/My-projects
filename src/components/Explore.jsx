import React from 'react';
import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom'; // Import Link

const Explore = ({ videos }) => {
  return (
    <div className="w-full h-full overflow-y-auto p-4 md:p-8">
      <h1 className="text-3xl font-bold mb-6 text-white">Explore</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {videos.map((video) => (
          // WRAP IN LINK
          <Link to={`/video/${video.id}`} key={video.id} className="relative group aspect-[9/16] bg-gray-800 rounded-xl overflow-hidden cursor-pointer hover:scale-[1.02] transition-transform duration-200">
            <video 
              src={video.url} 
              className="w-full h-full object-cover"
              muted
              loop
              onMouseEnter={(e) => e.target.play()}
              onMouseLeave={(e) => { e.target.pause(); e.target.currentTime = 0; }}
            />
            {/* ... Rest of your overlays (Gradient, Text, Likes) ... */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90" />
            <div className="absolute bottom-0 left-0 right-0 p-3">
              <h3 className="font-semibold text-white truncate text-sm md:text-base">{video.description}</h3>
              <div className="flex items-center justify-between mt-2">
                 <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gray-600 overflow-hidden">
                       {video.userPhoto ? <img src={video.userPhoto} alt={video.username}/> : <div className="w-full h-full bg-blue-500"/>}
                    </div>
                    <span className="text-xs text-gray-300 truncate max-w-[80px]">{video.username}</span>
                 </div>
                 <div className="flex items-center gap-1 text-gray-300">
                    <Heart size={14} className="text-white" />
                    <span className="text-xs font-bold">{video.likes ? video.likes.length : 0}</span>
                 </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
export default Explore;