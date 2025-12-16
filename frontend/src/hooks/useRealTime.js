import { useEffect, useRef, useCallback, useState } from 'react';
import { toast } from 'react-toastify';

const useRealTime = (onUpdate) => {
  const eventSourceRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      eventSourceRef.current = new EventSource('/api/events');
      
      eventSourceRef.current.onopen = () => {
        console.log('Real-time connection established');
        setIsConnected(true);
      };

      eventSourceRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'connected') {
            console.log('Connected to real-time updates');
            return;
          }

          // Call the update callback
          onUpdate(data);

          // Show toast notifications for certain events
          if (data.type === 'donation_created') {
            toast.info(`New donation: ${data.data.donation.title}`, {
              position: "top-right",
              autoClose: 5000,
            });
          } else if (data.type === 'donation_claimed') {
            toast.success(`Donation claimed: ${data.data.donation.title}`, {
              position: "top-right",
              autoClose: 5000,
            });
          } else if (data.type === 'donation_updated') {
            toast.info(`Donation updated: ${data.data.donation.title}`, {
              position: "top-right",
              autoClose: 5000,
            });
          } else if (data.type === 'donation_picked_up') {
            toast.success(`Donation picked up: ${data.data.donation.title}`, {
              position: "top-right",
              autoClose: 5000,
            });
          } else if (data.type === 'donation_deleted') {
            toast.warning(`Donation removed`, {
              position: "top-right",
              autoClose: 5000,
            });
          }
        } catch (error) {
          console.error('Error parsing SSE data:', error);
        }
      };

      eventSourceRef.current.onerror = (error) => {
        console.error('SSE connection error:', error);
        setIsConnected(false);
        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
          if (eventSourceRef.current) {
            connect();
          }
        }, 5000);
      };
    } catch (error) {
      console.error('Failed to establish SSE connection:', error);
    }
  }, [onUpdate]);

  useEffect(() => {
    connect();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [connect]);

  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  return { disconnect, connect, isConnected };
};

export default useRealTime;
