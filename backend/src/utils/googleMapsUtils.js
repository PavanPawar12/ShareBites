import axios from 'axios';

/**
 * Reverse geocode coordinates to get formatted address
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Promise<Object|null>} - Formatted address object or null if failed
 */
export const reverseGeocode = async (lat, lng) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      console.warn('Google Maps API key not found in environment variables');
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
    
    const response = await axios.get(url);
    const data = response.data;

    if (data.status !== 'OK' || !data.results || data.results.length === 0) {
      console.warn('Geocoding API returned no results:', data.status);
      return null;
    }

    const result = data.results[0];
    const formattedAddress = result.formatted_address;
    const addressComponents = result.address_components || [];

    // Extract address components
    const getComponent = (type) => {
      const component = addressComponents.find(c => c.types.includes(type));
      return component ? component.long_name : '';
    };

    const address = {
      street: `${getComponent('street_number')} ${getComponent('route')}`.trim() || formattedAddress,
      city: getComponent('locality') || getComponent('administrative_area_level_2'),
      state: getComponent('administrative_area_level_1'),
      zipCode: getComponent('postal_code'),
      country: getComponent('country'),
      formattedAddress: formattedAddress
    };

    return address;
  } catch (error) {
    console.error('Error in reverse geocoding:', error.message);
    return null;
  }
};

/**
 * Geocode an address to get coordinates
 * @param {string} address - Address to geocode
 * @returns {Promise<Object|null>} - Coordinates object or null if failed
 */
export const geocodeAddress = async (address) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      console.warn('Google Maps API key not found in environment variables');
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
    
    const response = await axios.get(url);
    const data = response.data;

    if (data.status !== 'OK' || !data.results || data.results.length === 0) {
      console.warn('Geocoding API returned no results:', data.status);
      return null;
    }

    const result = data.results[0];
    const location = result.geometry.location;

    return {
      lat: location.lat,
      lng: location.lng,
      formattedAddress: result.formatted_address
    };
  } catch (error) {
    console.error('Error in geocoding:', error.message);
    return null;
  }
};
