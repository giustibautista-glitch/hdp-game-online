/**
 * Toast.jsx - Notification toast component
 */

import React, { useEffect } from 'react';

export default function Toast({ message, type = 'info', onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [message]);

  const styles = {
    info: 'bg-gray-800 border-gray-600 text-white',
    success: 'bg-green-900/80 border-green-600 text-green-200',
    error: 'bg-red-900/80 border-red-600 text-red-200',
    warning: 'bg-yellow-900/80 border-yellow-600 text-yellow-200',
  };

  return (
    <div className={`toast-enter fixed bottom-6 left-1/2 -translate-x-1/2 z-50
      px-5 py-3 rounded-xl border shadow-2xl font-body text-sm font-medium
      max-w-xs text-center backdrop-blur-sm ${styles[type]}`}>
      {message}
    </div>
  );
}
