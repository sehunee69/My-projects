import React, { useState, useEffect, useRef } from 'react';
import { X, Send, User, Heart, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react'; // <--- Added Icons
import { db, auth } from '../firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';

const CommentsSidebar = ({ videoId, onClose }) => {
  const [user] = useAuthState(auth);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  
  // Tracks which comment we are replying to
  const [replyingTo, setReplyingTo] = useState(null); 
  
  // Tracks which threads are expanded (Show/Hide)
  const [expandedParents, setExpandedParents] = useState({}); // <--- NEW STATE

  const scrollRef = useRef(null);
  const inputRef = useRef(null); 

  // 1. Listen for ALL comments
  useEffect(() => {
    if (!videoId) return;
    const q = query(
      collection(db, "videos", String(videoId), "comments"),
      orderBy("createdAt", "asc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => console.error("Comment Error:", error));
    return () => unsubscribe();
  }, [videoId]);

  // 2. Handle Send
  const handleSend = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    // SMART PARENT ID LOGIC:
    // If replying to a Main Comment -> parentId is that comment's ID
    // If replying to a Reply -> parentId is the ORIGINAL Main Comment's ID (Flattening)
    const finalParentId = replyingTo ? (replyingTo.parentId || replyingTo.id) : null;

    try {
      await addDoc(collection(db, "videos", String(videoId), "comments"), {
        text: newComment,
        userId: user.uid,
        username: user.displayName || "Anonymous",
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        likes: [],
        parentId: finalParentId, 
        parentName: replyingTo ? replyingTo.username : null
      });
      
      // Auto-Expand the thread we just replied to
      if (finalParentId) {
        setExpandedParents(prev => ({ ...prev, [finalParentId]: true }));
      }
      
      setNewComment('');
      setReplyingTo(null); 
      
      // Auto-scroll only if it's a main comment
      if (!finalParentId && scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    } catch (error) {
      console.error("Send Failed:", error);
    }
  };

  // 3. Handle Like
  const handleLike = async (commentId, currentLikes) => {
    if (!user) return alert("Login to like!");
    const commentRef = doc(db, "videos", String(videoId), "comments", commentId);
    if (currentLikes?.includes(user.uid)) {
      await updateDoc(commentRef, { likes: arrayRemove(user.uid) });
    } else {
      await updateDoc(commentRef, { likes: arrayUnion(user.uid) });
    }
  };

  // 4. Set up Reply
  const initiateReply = (comment) => {
    setReplyingTo(comment);
    setNewComment(`@${comment.username} `);
    inputRef.current?.focus();
  };

  // 5. Toggle Show/Hide Replies
  const toggleThread = (parentId) => {
    setExpandedParents(prev => ({
      ...prev,
      [parentId]: !prev[parentId] // Toggle true/false
    }));
  };

  // --- SUB-COMPONENT: Single Comment Item ---
  const CommentItem = ({ comment, isReply = false }) => {
    const isLiked = comment.likes?.includes(user?.uid);
    const mentionRegex = /(@[\w]+)/g;

    return (
      <div className={`flex gap-3 mb-4 transition-all ${isReply ? 'ml-0' : ''}`}> {/* Removed ml-12 from here, handled in loop */}
        
        {/* Avatar */}
        {comment.photoURL ? (
          <img 
            src={comment.photoURL} 
            alt="user" 
            className={`rounded-full object-cover shrink-0 ${isReply ? 'w-6 h-6' : 'w-9 h-9'}`} 
          />
        ) : (
          <div className={`rounded-full bg-zinc-700 flex items-center justify-center shrink-0 ${isReply ? 'w-6 h-6' : 'w-9 h-9'}`}>
             <User size={isReply ? 12 : 16} className="text-zinc-400" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className={`text-zinc-300 font-bold ${isReply ? 'text-xs' : 'text-sm'}`}>
              {comment.username}
            </span>
            {comment.parentName && (
              <span className="text-zinc-500 text-[10px]">to {comment.parentName}</span>
            )}
          </div>

          <p className={`text-white leading-snug mt-0.5 break-words ${isReply ? 'text-xs opacity-90' : 'text-sm'}`}>
            {comment.text.split(mentionRegex).map((part, index) => (
               part.startsWith('@') && part.length > 1 ? (
                 <span key={index} className="text-blue-400 font-semibold">{part}</span>
               ) : part
            ))}
          </p>
          
          <div className="flex items-center gap-4 mt-2">
             <button onClick={() => handleLike(comment.id, comment.likes || [])} className="flex items-center gap-1 group">
                <Heart size={14} className={`transition ${isLiked ? 'fill-red-500 text-red-500' : 'text-zinc-500 group-hover:text-red-500'}`} />
                <span className="text-xs text-zinc-500">{(comment.likes || []).length > 0 && (comment.likes || []).length}</span>
             </button>
             <button onClick={() => initiateReply(comment)} className="text-xs text-zinc-500 font-semibold hover:text-white transition">
               Reply
             </button>
          </div>
        </div>
      </div>
    );
  };

  const rootComments = comments.filter(c => !c.parentId); 
  const getReplies = (parentId) => comments.filter(c => c.parentId === parentId); 

  return (
    <div className="w-full md:w-[400px] h-[50vh] md:h-full bg-zinc-900 border-l border-zinc-800 flex flex-col absolute md:static bottom-0 z-40 shadow-2xl">
      
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900">
        <h3 className="font-bold text-white">Comments ({comments.length})</h3>
        <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition">
          <X size={20} />
        </button>
      </div>

      {/* List */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {rootComments.length === 0 ? (
           <div className="text-center mt-10 space-y-2 opacity-50">
             <MessageSquare size={48} className="mx-auto text-zinc-600" />
             <p className="text-sm text-zinc-400">No comments yet.</p>
           </div>
        ) : (
          rootComments.map((rootComment) => {
            const replies = getReplies(rootComment.id);
            const isExpanded = expandedParents[rootComment.id];

            return (
              <div key={rootComment.id}>
                {/* 1. Main Comment */}
                <CommentItem comment={rootComment} />

                {/* 2. Reply Thread Logic */}
                {replies.length > 0 && (
                  <div className="ml-12 mb-4 relative"> {/* Indent container */}
                    
                    {/* Visual Connector Line (Optional) */}
                    {isExpanded && <div className="absolute left-[-20px] top-0 bottom-4 w-[2px] bg-zinc-800/50"></div>}

                    {/* Toggle Button */}
                    <button 
                      onClick={() => toggleThread(rootComment.id)}
                      className="text-zinc-500 text-xs font-semibold flex items-center gap-2 hover:text-zinc-300 transition mb-3"
                    >
                      <div className="w-8 h-[1px] bg-zinc-700"></div> {/* Horizontal Line */}
                      {isExpanded ? (
                        <>Hide <ChevronUp size={14} /></>
                      ) : (
                        <>View {replies.length} replies <ChevronDown size={14} /></>
                      )}
                    </button>

                    {/* 3. The Hidden Replies */}
                    {isExpanded && (
                      <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                        {replies.map(reply => (
                           <CommentItem key={reply.id} comment={reply} isReply={true} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-zinc-800 bg-zinc-900">
        {replyingTo && (
          <div className="flex justify-between items-center bg-zinc-800/50 px-3 py-1 rounded-t-lg text-xs text-zinc-400 border border-zinc-700 border-b-0">
             <span>Replying to <span className="text-blue-400 font-bold">@{replyingTo.username}</span></span>
             <button onClick={() => { setReplyingTo(null); setNewComment(''); }} className="hover:text-white"><X size={14}/></button>
          </div>
        )}

        <form onSubmit={handleSend} className={`flex gap-3 items-center ${replyingTo ? 'bg-zinc-800/50 rounded-b-lg p-2 border border-t-0 border-zinc-700' : ''}`}>
          <input 
            ref={inputRef}
            type="text" 
            placeholder={replyingTo ? "Write a reply..." : "Add a comment..."}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="flex-1 bg-zinc-800 text-white text-sm rounded-full px-4 py-3 outline-none focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-zinc-500"
          />
          <button type="submit" disabled={!newComment.trim()} className="p-3 bg-blue-600 rounded-full text-white hover:bg-blue-500 disabled:opacity-50 transition">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default CommentsSidebar;