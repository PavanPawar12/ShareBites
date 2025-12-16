import React, { useState, useEffect } from 'react';
import { FaBell, FaTimes, FaHandHoldingHeart } from 'react-icons/fa';

const RealTimeNotification = ({ isConnected, lastUpdate }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (lastUpdate) {
      setNotification(lastUpdate);
      setIsVisible(true);
      
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [lastUpdate]);

  if (!isVisible || !notification) return null;

  return (
    <div className="fixed top-4 right-4 z-50 animate-slide-in">
      <div className="bg-white rounded-lg shadow-lg border-l-4 border-green-500 p-4 max-w-sm">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <FaHandHoldingHeart className="h-4 w-4 text-green-600" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">
              {notification.type === 'donation_created' ? 'New Donation' : 'Donation Updated'}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              {notification.data?.donation?.title}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {new Date(notification.timestamp).toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={() => setIsVisible(false)}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600"
          >
            <FaTimes className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default RealTimeNotification;
