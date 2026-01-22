import React, { useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import axios from 'axios'; 

// --- CONFIGURATION ---
const CLOUD_NAME = "dfrle1sve"; 
const UPLOAD_PRESET = "dcism_upload"; 

const UploadModal = ({ isOpen, onClose, onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0); 

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.size > 100 * 1024 * 1024) {
        alert("File is too big! Keep it under 100MB.");
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    try {
      const response = await axios.post(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`,
        formData,
        {
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setProgress(percentCompleted);
          },
        }
      );

      const data = response.data;

      if (data.secure_url) {
        const newVideo = {
            url: data.secure_url,
            public_id: data.public_id, // <--- CRITICAL FIX: SAVING THE ID
            username: "@me", 
            description: caption || "No caption provided",
            likes: [], // Changed from "0" to empty array [] so likes work properly
            comments: "0"
        };

        // Pass this data back to App.jsx to save in Firestore
        onUploadSuccess(newVideo);
        
        setFile(null);
        setCaption("");
        setUploading(false);
        setProgress(0);
        onClose();
        alert("Published!");
      }
    } catch (error) {
      console.error("Error uploading:", error);
      alert("Upload failed. Check console.");
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-700 w-full max-w-md rounded-2xl p-6 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-white">
          <X size={24} />
        </button>
        
        <h2 className="text-xl font-bold text-white mb-6">Upload Short</h2>
        
        <div className="border-2 border-dashed border-zinc-700 rounded-xl h-48 flex flex-col items-center justify-center gap-4 text-zinc-400 bg-zinc-900/50 relative overflow-hidden group">
          {file ? (
             <video src={URL.createObjectURL(file)} className="h-full w-full object-cover" />
          ) : (
            <>
              <Upload size={32} className="group-hover:-translate-y-1 transition" />
              <p className="text-sm font-medium">Click to select video</p>
            </>
          )}
          <input type="file" accept="video/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
        </div>

        {/* --- PROGRESS BAR --- */}
        {uploading && (
          <div className="w-full bg-zinc-800 rounded-full h-2.5 mt-4 overflow-hidden">
            <div 
              className="bg-blue-600 h-full transition-all duration-300 ease-out" 
              style={{ width: `${progress}%` }}
            ></div>
            <p className="text-xs text-center mt-1 text-zinc-500">{progress}% Uploading...</p>
          </div>
        )}

        <div className="mt-6 space-y-4">
          <input 
            type="text" 
            placeholder="Caption..." 
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full bg-zinc-800 border-none rounded-lg p-3 text-white outline-none focus:ring-2 focus:ring-blue-600 transition" 
          />
          <button 
            onClick={handleUpload}
            disabled={uploading || !file}
            className={`w-full font-bold py-3 rounded-lg transition flex items-center justify-center gap-2
              ${uploading || !file ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'}
            `}
          >
            {uploading ? <Loader2 className="animate-spin" /> : "Post Video"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadModal;