import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { FaMapMarkerAlt, FaUtensils, FaClock } from 'react-icons/fa';
import { toast } from 'react-toastify';

const MyDonations = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentUserLocation, setCurrentUserLocation] = useState(null);

  // Function to get current user's location
  const getCurrentUserLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCurrentUserLocation({ lat, lng });
      },
      (error) => {
        console.error('Error getting current location:', error);
        toast.error("Unable to get your current location.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/donations/my-donations', { params: { page: 1, limit: 20 } });
        setItems(data?.data?.donations || []);
      } catch (e) {
        toast.error('Failed to load your donations');
      } finally {
        setLoading(false);
      }
    };
    load();
    
    // Get current user's location for route planning
    getCurrentUserLocation();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Donations</h1>
          <p className="text-gray-600">All donations you have posted</p>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-gray-600">You haven’t donated yet. Start by posting your first donation!</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((d) => (
              <div key={d._id} className="bg-white rounded-xl shadow p-6">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-xl font-semibold text-gray-900">{d.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${d.status === 'available' ? 'bg-green-100 text-green-800' : d.status === 'claimed' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>{d.status}</span>
                </div>
                <p className="text-gray-700 mb-4">{d.description}</p>
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-4">
                  <div className="flex items-center gap-2"><FaUtensils className="text-green-600" /> {d.quantity?.amount} {d.quantity?.unit}</div>
                  <div className="flex items-center gap-2"><FaClock className="text-red-600" /> Expires: {d.expiryTime ? new Date(d.expiryTime).toLocaleString() : '-'}</div>
                  <div className="flex items-center gap-2 col-span-2"><FaMapMarkerAlt className="text-blue-600" /> {d.fullAddress || d.location?.address?.street || '-'}</div>
                </div>

                {/* Coordinates and Route Button */}
                {d.location?.coordinates?.coordinates && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FaMapMarkerAlt className="text-gray-500" />
                        <span className="text-sm text-gray-600">
                          <strong>Coordinates:</strong> {d.location.coordinates.coordinates[1].toFixed(6)}, {d.location.coordinates.coordinates[0].toFixed(6)}
                        </span>
                      </div>
                      {currentUserLocation && (
                        <button
                          onClick={() => {
                            const url = `https://www.google.com/maps/dir/?api=1&origin=${currentUserLocation.lat},${currentUserLocation.lng}&destination=${d.location.coordinates.coordinates[1]},${d.location.coordinates.coordinates[0]}`;
                            window.open(url, '_blank');
                          }}
                          className="flex items-center space-x-2 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200 text-sm"
                          title="Open Google Maps with directions from your location to this donation"
                        >
                          <FaMapMarkerAlt />
                          <span>View Route</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyDonations;


