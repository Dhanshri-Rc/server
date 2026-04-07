/**
 * Fare calculation utility
 * Prices in INR
 */

const VEHICLE_PRICING = {
  bike: {
    basePrice: 30,
    pricePerKm: 8,
    displayName: 'Bike',
    maxWeight: 20, // kg
    icon: '🏍️',
  },
  mini_truck: {
    basePrice: 80,
    pricePerKm: 15,
    displayName: 'Mini Truck',
    maxWeight: 500,
    icon: '🚐',
  },
  large_truck: {
    basePrice: 150,
    pricePerKm: 25,
    displayName: 'Large Truck',
    maxWeight: 2000,
    icon: '🚛',
  },
};

/**
 * Calculate fare based on distance and vehicle type
 * @param {number} distanceKm - Distance in kilometers
 * @param {string} vehicleType - Type of vehicle
 * @returns {object} Fare breakdown
 */
const calculateFare = (distanceKm, vehicleType) => {
  const pricing = VEHICLE_PRICING[vehicleType];
  if (!pricing) throw new Error('Invalid vehicle type');

  const base = pricing.basePrice;
  const perKm = pricing.pricePerKm;
  const distanceFare = distanceKm * perKm;
  const total = Math.round(base + distanceFare);

  return {
    base,
    perKm,
    distanceFare: Math.round(distanceFare),
    total,
    currency: 'INR',
  };
};

/**
 * Calculate distance between two lat/lng points using Haversine formula
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Estimate delivery time based on distance and vehicle type
 * @returns {number} Time in minutes
 */
const estimateDeliveryTime = (distanceKm, vehicleType) => {
  const speedMap = { bike: 30, mini_truck: 25, large_truck: 20 }; // km/h
  const speed = speedMap[vehicleType] || 25;
  const travelTime = (distanceKm / speed) * 60; // convert to minutes
  const bufferTime = 10; // pickup and misc buffer
  return Math.round(travelTime + bufferTime);
};

module.exports = { calculateFare, calculateDistance, estimateDeliveryTime, VEHICLE_PRICING };
