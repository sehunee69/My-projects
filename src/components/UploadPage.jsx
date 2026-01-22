// src/pages/UploadPage.jsx
import React from 'react';
import Navbar from '../components/Navbar';
import UploadModal from '../components/UploadModal'; // Your existing component

const UploadPage = () => {
  return (
    <div className="flex bg-gray-900 min-h-screen">
      <Navbar />
      
      {/* Main Content Area */}
      <div className="flex-1 flex items-center justify-center p-10">
        
        {/* Reuse the Modal Logic here. 
           If UploadModal has a 'close' button, you might want to hide it
           since this is a dedicated page now.
        */}
        <div className="w-full max-w-2xl">
            <UploadModal /> 
        </div>

      </div>
    </div>
  );
};

export default UploadPage;