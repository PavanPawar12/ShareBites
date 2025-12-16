import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { 
  FaHeart, 
  FaUtensils, 
  FaHandHoldingHeart, 
  FaUsers, 
  FaPlus,
  FaSearch,
  FaBell,
  FaUser,
  FaChartLine,
  FaLeaf,
  FaGlobe,
  FaTrophy,
  FaLightbulb,
  FaArrowUp,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaSync
} from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../api/api";
import useRealTime from "../hooks/useRealTime";
import RealTimeNotification from "../components/RealTimeNotification";

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    donorsCount: 0,
    acceptancesCount: 0,
    activeDonationsCount: 0,
    pendingRequestsCount: 0,
    totalDonations: 0,
    totalMeals: 0,
    foodWasteReduced: 0,
    peopleHelped: 0,
    carbonSaved: 0
  });
  const [userStats, setUserStats] = useState({
    totalDonations: 0,
    availableDonations: 0,
    claimedDonations: 0,
    pickedUpDonations: 0,
    totalMeals: 0,
    foodWasteReduced: 0,
    peopleHelped: 0,
    carbonSaved: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Fetch all dashboard data
  const fetchDashboardData = useCallback(async () => {
    try {
      // Get current user
      const me = await api.get("/auth/me");
      const meUser = me?.data?.data?.user;
      if (meUser) {
        setUser(meUser);
      }

      // Load platform stats
      try {
        const res = await api.get('/stats');
        const s = res?.data?.data || {};
        setStats({
          donorsCount: s.donorsCount || 0,
          acceptancesCount: s.acceptancesCount || 0,
          activeDonationsCount: s.activeDonationsCount || 0,
          pendingRequestsCount: s.pendingRequestsCount || 0,
          totalDonations: s.totalDonations || 0,
          totalMeals: s.totalMeals || 0,
          foodWasteReduced: s.foodWasteReduced || 0,
          peopleHelped: s.peopleHelped || 0,
          carbonSaved: s.carbonSaved || 0
        });
      } catch (error) {
        console.log('Error loading platform stats:', error);
      }

      // Load user-specific stats if user is a donor
      if (meUser?.userType === 'donor') {
        try {
          const userStatsRes = await api.get('/donations/stats');
          const userStatsData = userStatsRes?.data?.data?.stats || {};
          
          // Calculate impact metrics
          const foodWasteReduced = userStatsData.totalMeals * 0.5; // 0.5kg per meal
          const peopleHelped = userStatsData.claimedDonations * 10; // 10 people per donation
          const carbonSaved = userStatsData.totalMeals * 0.3; // 0.3kg CO2 per meal
          
          setUserStats({
            totalDonations: userStatsData.totalDonations || 0,
            availableDonations: userStatsData.availableDonations || 0,
            claimedDonations: userStatsData.claimedDonations || 0,
            pickedUpDonations: userStatsData.pickedUpDonations || 0,
            totalMeals: userStatsData.totalMeals || 0,
            foodWasteReduced: Math.round(foodWasteReduced),
            peopleHelped: peopleHelped,
            carbonSaved: Math.round(carbonSaved)
          });
        } catch (error) {
          console.log('Error loading user stats:', error);
        }
      }

      // Load recent activities
      try {
        const activitiesRes = await api.get('/stats/activities?limit=5');
        const activities = activitiesRes?.data?.data?.activities || [];
        
        const formattedActivities = activities.map((activity) => ({
          id: activity.id,
          type: activity.type,
          title: activity.title,
          description: activity.description,
          time: new Date(activity.time).toLocaleDateString(),
          status: activity.status
        }));

        if (formattedActivities.length === 0) {
          setRecentActivities([
            { id: 1, type: "donation", title: "Welcome to ShareBites", description: "You're all set!", time: "Just now", status: "completed" }
          ]);
        } else {
          setRecentActivities(formattedActivities);
        }
      } catch (error) {
        console.log('Error loading recent activities:', error);
        setRecentActivities([
          { id: 1, type: "donation", title: "Welcome to ShareBites", description: "You're all set!", time: "Just now", status: "completed" }
        ]);
      }
    } catch (e) {
      console.log('Error in dashboard bootstrap:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Real-time updates handler
  const handleRealTimeUpdate = useCallback((data) => {
    if (data.type === 'donation_created' || data.type === 'donation_claimed' || 
        data.type === 'donation_updated' || data.type === 'donation_picked_up' || 
        data.type === 'donation_deleted') {
      // Set last update for notification
      setLastUpdate(data);
      
      // Refresh dashboard data immediately when donations change
      setIsRefreshing(true);
      fetchDashboardData();
    }
  }, [fetchDashboardData]);

  // Initialize real-time connection
  const { isConnected } = useRealTime(handleRealTimeUpdate);

  // Auto-refresh every 60 seconds as backup
  useEffect(() => {
    const interval = setInterval(() => {
      setIsRefreshing(true);
      fetchDashboardData();
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  // Manual refresh function
  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDashboardData();
    toast.success('Dashboard refreshed!');
  };

  const ImpactCard = ({ icon: Icon, title, value, color, description, trend }) => (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
          <Icon className={`h-6 w-6 ${color.replace('bg-', 'text-')}`} />
        </div>
        {trend && (
          <div className="flex items-center text-green-600 text-sm">
            <FaArrowUp className="h-3 w-3 mr-1" />
            <span>{trend}</span>
          </div>
        )}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
        <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
        {description && (
          <p className="text-xs text-gray-500">{description}</p>
        )}
      </div>
    </div>
  );

  const ImpactActivityCard = ({ activity }) => {
    const getStatusColor = (status) => {
      switch (status) {
        case "completed": return "text-green-600 bg-green-100 border-green-200";
        case "pending": return "text-yellow-600 bg-yellow-100 border-yellow-200";
        case "cancelled": return "text-red-600 bg-red-100 border-red-200";
        default: return "text-gray-600 bg-gray-100 border-gray-200";
      }
    };

    const getTypeIcon = (type) => {
      switch (type) {
        case "donation": return <FaHandHoldingHeart className="h-4 w-4" />;
        case "request": return <FaUtensils className="h-4 w-4" />;
        case "delivery": return <FaUsers className="h-4 w-4" />;
        default: return <FaBell className="h-4 w-4" />;
      }
    };

    return (
      <div className="flex items-start space-x-4 p-5 bg-gradient-to-r from-white to-gray-50 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-green-200 rounded-xl flex items-center justify-center text-green-600 shadow-sm">
            {getTypeIcon(activity.type)}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 mb-1">{activity.title}</p>
          <p className="text-sm text-gray-600 mb-3">{activity.description}</p>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500 flex items-center">
              <FaCalendarAlt className="h-3 w-3 mr-1" />
              {activity.time}
            </span>
            <span className={`text-xs px-3 py-1 rounded-full border ${getStatusColor(activity.status)} font-medium`}>
              {activity.status}
            </span>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // If no user is loaded, show a message
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600 mb-4">Please log in to access your dashboard.</p>
          <Link
            to="/login"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 min-h-full">
      <RealTimeNotification lastUpdate={lastUpdate} />
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-gray-200 mb-8">
        <div className="px-6 py-6">
          <div className="flex justify-between items-center">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FaTrophy className="h-5 w-5 text-white" />
                </div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                  Impact Board
                </h1>
              </div>
              <p className="text-gray-600 text-lg">Welcome back, <span className="font-semibold text-gray-800">{user?.name || "User"}</span>! Let's make a difference together.</p>
            </div>
            <div className="flex items-center space-x-4">
              <button 
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-3 text-gray-400 hover:text-gray-600 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 disabled:opacity-50"
              >
                <FaSync className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${isConnected ? 'bg-green-100' : 'bg-red-100'}`}>
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className={`text-xs font-medium ${isConnected ? 'text-green-700' : 'text-red-700'}`}>
                  {isConnected ? 'LIVE' : 'OFFLINE'}
                </span>
              </div>
              <button className="p-3 text-gray-400 hover:text-gray-600 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                <FaBell className="h-5 w-5" />
              </button>
              <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-blue-100 rounded-xl flex items-center justify-center shadow-sm">
                <FaUser className="h-4 w-4 text-green-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6">
        {/* Quick Actions */}
        <div className="mb-8">
          <div className="flex flex-wrap gap-4">
            <Link
              to="/dashboard/donations"
              className="flex items-center space-x-3 bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-4 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <FaPlus className="h-5 w-5" />
              <span className="font-semibold">Donate Food</span>
            </Link>
            <Link
              to="/dashboard/requests"
              className="flex items-center space-x-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-4 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <FaSearch className="h-5 w-5" />
              <span className="font-semibold">Find Food</span>
            </Link>
          </div>
        </div>

        {/* Global Impact Stats */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border border-gray-100">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-8 h-8 bg-gradient-to-br from-green-100 to-blue-100 rounded-lg flex items-center justify-center">
              <FaGlobe className="h-4 w-4 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Global Impact</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-xl">
              <div className="text-2xl font-bold text-green-600">{stats.foodWasteReduced}</div>
              <div className="text-sm text-gray-600">kg Food Waste Reduced</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl">
              <div className="text-2xl font-bold text-blue-600">{stats.peopleHelped}</div>
              <div className="text-sm text-gray-600">People Helped</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl">
              <div className="text-2xl font-bold text-purple-600">{stats.carbonSaved}</div>
              <div className="text-sm text-gray-600">kg CO2 Saved</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-r from-yellow-50 to-yellow-100 rounded-xl">
              <div className="text-2xl font-bold text-yellow-600">{stats.totalMeals}</div>
              <div className="text-sm text-gray-600">Total Meals</div>
            </div>
          </div>
        </div>

        {/* Impact Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <ImpactCard
            icon={FaUsers}
            title="Community Donors"
            value={stats.donorsCount}
            color="text-green-600"
            description="Active food donors"
            trend="+12% this month"
          />
          <ImpactCard
            icon={FaUtensils}
            title="Successful Deliveries"
            value={stats.acceptancesCount}
            color="text-blue-600"
            description="Food items delivered"
            trend="+8% this week"
          />
          <ImpactCard
            icon={FaHandHoldingHeart}
            title="Available Donations"
            value={stats.activeDonationsCount}
            color="text-purple-600"
            description="Ready for pickup"
            trend="+15% today"
          />
          <ImpactCard
            icon={FaChartLine}
            title="Pending Requests"
            value={stats.pendingRequestsCount}
            color="text-yellow-600"
            description="Awaiting fulfillment"
            trend="+5% this week"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Impact Activities */}
          <div className="lg:col-span-2">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-gray-100">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-100 to-blue-100 rounded-lg flex items-center justify-center">
                    <FaGlobe className="h-4 w-4 text-green-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">Recent Impact Activities</h2>
                </div>
                <Link
                  to="/activities"
                  className="text-green-600 hover:text-green-700 text-sm font-semibold flex items-center space-x-1 hover:underline"
                >
                  <span>View all</span>
                  <FaArrowUp className="h-3 w-3 transform rotate-45" />
                </Link>
              </div>
              <div className="space-y-4">
                {recentActivities.map((activity) => (
                  <ImpactActivityCard key={activity.id} activity={activity} />
                ))}
              </div>
            </div>
          </div>

          {/* Impact Insights & Tips */}
          <div className="space-y-6">
            {/* Personal Impact Summary */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-br from-green-100 to-blue-100 rounded-lg flex items-center justify-center">
                  <FaLeaf className="h-4 w-4 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Your Impact</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gradient-to-r from-green-50 to-green-100 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <FaLeaf className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-gray-700">Food waste reduced</span>
                  </div>
                  <span className="text-lg font-bold text-green-600">{userStats.foodWasteReduced} kg</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <FaUsers className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-gray-700">People helped</span>
                  </div>
                  <span className="text-lg font-bold text-blue-600">{userStats.peopleHelped}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <FaGlobe className="h-4 w-4 text-purple-600" />
                    <span className="text-sm font-medium text-gray-700">Carbon saved</span>
                  </div>
                  <span className="text-lg font-bold text-purple-600">{userStats.carbonSaved} kg CO2</span>
                </div>
              </div>
            </div>

            {/* Impact Tips */}
            <div className="bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 rounded-2xl p-6 border border-green-100">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-lg flex items-center justify-center">
                  <FaLightbulb className="h-4 w-4 text-yellow-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Impact Tips</h3>
              </div>
              <ul className="space-y-3 text-sm text-gray-700">
                <li className="flex items-start space-x-2">
                  <span className="text-green-600 font-bold">•</span>
                  <span>Donate food within 2 hours of preparation for maximum freshness</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-600 font-bold">•</span>
                  <span>Include detailed allergen information for safety</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-600 font-bold">•</span>
                  <span>Use proper packaging to ensure safe transport</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-600 font-bold">•</span>
                  <span>Update your availability regularly for better matching</span>
                </li>
              </ul>
            </div>

            {/* Quick Actions */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                  <FaMapMarkerAlt className="h-4 w-4 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Quick Actions</h3>
              </div>
              <div className="space-y-3">
                <Link
                  to="/dashboard/profile"
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:from-gray-100 hover:to-gray-200 transition-all duration-200"
                >
                  <span className="text-sm font-medium text-gray-700">Update Profile</span>
                  <FaArrowUp className="h-3 w-3 text-gray-400 transform rotate-45" />
                </Link>
                <Link
                  to="/dashboard/donations"
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:from-gray-100 hover:to-gray-200 transition-all duration-200"
                >
                  <span className="text-sm font-medium text-gray-700">Manage Donations</span>
                  <FaArrowUp className="h-3 w-3 text-gray-400 transform rotate-45" />
                </Link>
                <Link
                  to="/dashboard/requests"
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:from-gray-100 hover:to-gray-200 transition-all duration-200"
                >
                  <span className="text-sm font-medium text-gray-700">View Requests</span>
                  <FaArrowUp className="h-3 w-3 text-gray-400 transform rotate-45" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
