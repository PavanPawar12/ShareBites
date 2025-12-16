import { asyncHandler } from '../middleware/errorHandler.js';
import User from '../models/User.js';
import Donation from '../models/Donation.js';
import Request from '../models/Request.js';

// @desc    Get global platform stats
// @route   GET /api/stats
// @access  Public
export const getPlatformStats = asyncHandler(async (req, res) => {
  const [donorsCount, acceptancesCount, activeDonationsCount, pendingRequestsCount, totalDonations, totalMeals] = await Promise.all([
    User.countDocuments({ userType: 'donor', isActive: true }),
    Donation.countDocuments({ status: 'claimed' }),
    Donation.countDocuments({ status: 'available' }),
    Request.countDocuments({ status: 'pending' }),
    Donation.countDocuments(),
    Donation.aggregate([
      {
        $group: {
          _id: null,
          totalMeals: { $sum: '$quantity.amount' }
        }
      }
    ])
  ]);

  // Calculate additional metrics
  const totalMealsCount = totalMeals[0]?.totalMeals || 0;
  const foodWasteReduced = Math.round(totalMealsCount * 0.5); // 0.5kg per meal
  const peopleHelped = acceptancesCount * 10; // 10 people per donation
  const carbonSaved = Math.round(totalMealsCount * 0.3); // 0.3kg CO2 per meal

  res.json({
    success: true,
    data: {
      donorsCount: donorsCount || 0,
      acceptancesCount: acceptancesCount || 0,
      activeDonationsCount: activeDonationsCount || 0,
      pendingRequestsCount: pendingRequestsCount || 0,
      totalDonations: totalDonations || 0,
      totalMeals: totalMealsCount,
      foodWasteReduced,
      peopleHelped,
      carbonSaved
    }
  });
});

// @desc    Get recent activities for dashboard
// @route   GET /api/stats/activities
// @access  Private
export const getRecentActivities = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  
  // Get recent donations
  const recentDonations = await Donation.find()
    .populate('donor', 'name organization')
    .populate('claimedBy', 'name organization')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit));

  const activities = recentDonations.map(donation => ({
    id: donation._id,
    type: 'donation',
    title: donation.title,
    description: `${donation.quantity?.amount} ${donation.quantity?.unit} - ${donation.donor?.name || donation.donor?.organization || 'Anonymous'}`,
    time: donation.createdAt,
    status: donation.status,
    donor: donation.donor?.name || donation.donor?.organization,
    claimedBy: donation.claimedBy?.name || donation.claimedBy?.organization
  }));

  res.json({
    success: true,
    data: {
      activities
    }
  });
});



