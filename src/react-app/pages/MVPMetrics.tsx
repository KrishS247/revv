import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { 
  BarChart3, 
  Users, 
  MessageSquare, 
  ShoppingBag, 
  Calendar, 
  TrendingUp,
  CheckCircle,
  Activity,
  DollarSign,
  UserCheck
} from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi } from '@/react-app/hooks/useApi';

interface MVPMetrics {
  totalUsers: number;
  verifiedUsers: number;
  totalPosts: number;
  totalListings: number;
  completedTransactions: number;
  totalEvents: number;
  eventsHosted: number;
  eventsAttended: number;
  averageRepScore: number;
  repScoreGrowth: {
    thisWeek: number;
    thisMonth: number;
  };
  dailyStats: {
    date: string;
    newUsers: number;
    newPosts: number;
    newListings: number;
    newEvents: number;
  }[];
}

// Future: Add reputation trend visualization interface
// interface RepGrowthTrend {
//   date: string;
//   averageScore: number;
//   newUsers: number;
// }

export default function MVPMetrics() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [timeframe, setTimeframe] = useState('30');

  const { data: metrics, loading: metricsLoading, refetch } = useApi<MVPMetrics>(
    `/api/metrics/overview?days=${timeframe}`,
    [timeframe]
  );

  // Future: Add reputation trend visualization
  // const { data: repTrend } = useApi<RepGrowthTrend[]>(
  //   `/api/metrics/reputation-trend?days=${timeframe}`,
  //   [timeframe]
  // );

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
    }
  }, [user, isPending, navigate]);

  useEffect(() => {
    // Check if user is an admin/moderator
    if (user) {
      fetch('/api/users/me')
        .then(res => res.json())
        .then(() => {
          // This would check admin status - for now allow all authenticated users
        })
        .catch(() => {
          navigate('/');
        });
    }
  }, [user, navigate]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const timeframes = [
    { value: '7', label: 'Last 7 days' },
    { value: '30', label: 'Last 30 days' },
    { value: '90', label: 'Last 90 days' },
    { value: '365', label: 'Last year' }
  ];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">MVP Metrics Dashboard</h1>
              <p className="text-gray-400">Track key performance indicators for Revv</p>
            </div>
          </div>

          {/* Timeframe Selector */}
          <div className="flex items-center space-x-2">
            <span className="text-gray-300 text-sm">Period:</span>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {timeframes.map((tf) => (
                <option key={tf.value} value={tf.value}>
                  {tf.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => refetch()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Activity className="w-4 h-4" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {metricsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-xl border border-gray-700 p-6 animate-pulse">
                <div className="h-4 bg-gray-700 rounded mb-2"></div>
                <div className="h-8 bg-gray-700 rounded mb-2"></div>
                <div className="h-3 bg-gray-700 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : metrics ? (
          <>
            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {/* Total Users */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-400" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{metrics.totalUsers}</div>
                    <div className="text-gray-400 text-sm">Total Users</div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-green-400" />
                  <span className="text-green-400 text-sm font-medium">
                    {metrics.verifiedUsers} verified
                  </span>
                  <span className="text-gray-400 text-sm">
                    ({Math.round((metrics.verifiedUsers / metrics.totalUsers) * 100)}%)
                  </span>
                </div>
              </div>

              {/* Posts Created */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-purple-400" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{metrics.totalPosts}</div>
                    <div className="text-gray-400 text-sm">Posts Created</div>
                  </div>
                </div>
                <div className="text-gray-400 text-sm">
                  {(metrics.totalPosts / Math.max(metrics.totalUsers, 1)).toFixed(1)} posts per user
                </div>
              </div>

              {/* Marketplace Activity */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6 text-green-400" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{metrics.totalListings}</div>
                    <div className="text-gray-400 text-sm">Listings Created</div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4 text-green-400" />
                  <span className="text-green-400 text-sm font-medium">
                    {metrics.completedTransactions} transactions
                  </span>
                  <span className="text-gray-400 text-sm">
                    ({metrics.totalListings > 0 ? Math.round((metrics.completedTransactions / metrics.totalListings) * 100) : 0}% conversion)
                  </span>
                </div>
              </div>

              {/* Events Activity */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-orange-400" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{metrics.totalEvents}</div>
                    <div className="text-gray-400 text-sm">Events Created</div>
                  </div>
                </div>
                <div className="text-gray-400 text-sm">
                  {metrics.eventsAttended} total attendances
                </div>
              </div>
            </div>

            {/* Reputation Metrics */}
            <div className="grid lg:grid-cols-3 gap-6 mb-8">
              {/* Average Rep Score */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Average Rep Score</h3>
                    <p className="text-gray-400 text-sm">Community trustworthiness</p>
                  </div>
                </div>
                <div className="text-3xl font-bold text-yellow-400 mb-2">
                  {metrics.averageRepScore.toFixed(1)}
                </div>
                <div className="text-gray-400 text-sm">
                  Across {metrics.totalUsers} users
                </div>
              </div>

              {/* Rep Growth This Week */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Weekly Growth</h3>
                    <p className="text-gray-400 text-sm">Rep points earned</p>
                  </div>
                </div>
                <div className="text-3xl font-bold text-green-400 mb-2">
                  +{metrics.repScoreGrowth.thisWeek}
                </div>
                <div className="text-gray-400 text-sm">
                  Total rep earned this week
                </div>
              </div>

              {/* Rep Growth This Month */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <Activity className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Monthly Growth</h3>
                    <p className="text-gray-400 text-sm">Rep points earned</p>
                  </div>
                </div>
                <div className="text-3xl font-bold text-blue-400 mb-2">
                  +{metrics.repScoreGrowth.thisMonth}
                </div>
                <div className="text-gray-400 text-sm">
                  Total rep earned this month
                </div>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Activity Breakdown */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <h3 className="text-xl font-bold text-white mb-6">Activity Breakdown</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <MessageSquare className="w-4 h-4 text-purple-400" />
                      </div>
                      <span className="text-gray-300">Posts per user</span>
                    </div>
                    <span className="text-white font-semibold">
                      {(metrics.totalPosts / Math.max(metrics.totalUsers, 1)).toFixed(1)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <ShoppingBag className="w-4 h-4 text-green-400" />
                      </div>
                      <span className="text-gray-300">Listing conversion rate</span>
                    </div>
                    <span className="text-white font-semibold">
                      {metrics.totalListings > 0 ? ((metrics.completedTransactions / metrics.totalListings) * 100).toFixed(1) : '0'}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-orange-400" />
                      </div>
                      <span className="text-gray-300">Avg attendees per event</span>
                    </div>
                    <span className="text-white font-semibold">
                      {metrics.totalEvents > 0 ? (metrics.eventsAttended / metrics.totalEvents).toFixed(1) : '0'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <UserCheck className="w-4 h-4 text-blue-400" />
                      </div>
                      <span className="text-gray-300">Verification rate</span>
                    </div>
                    <span className="text-white font-semibold">
                      {((metrics.verifiedUsers / Math.max(metrics.totalUsers, 1)) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Daily Activity Chart (Simplified) */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <h3 className="text-xl font-bold text-white mb-6">Recent Daily Activity</h3>
                {metrics.dailyStats && metrics.dailyStats.length > 0 ? (
                  <div className="space-y-3">
                    {metrics.dailyStats.slice(-7).map((day, index) => (
                      <div key={index} className="flex items-center justify-between py-2">
                        <span className="text-gray-300 text-sm">
                          {new Date(day.date).toLocaleDateString()}
                        </span>
                        <div className="flex space-x-4 text-sm">
                          <span className="text-blue-400">{day.newUsers} users</span>
                          <span className="text-purple-400">{day.newPosts} posts</span>
                          <span className="text-green-400">{day.newListings} listings</span>
                          <span className="text-orange-400">{day.newEvents} events</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400">No daily activity data available</p>
                  </div>
                )}
              </div>
            </div>

            {/* Summary Insights */}
            <div className="mt-8 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">Key Insights</h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-blue-300 mb-2">
                    <strong>User Engagement:</strong> {((metrics.verifiedUsers / Math.max(metrics.totalUsers, 1)) * 100).toFixed(0)}% of users are verified, 
                    showing strong commitment to the platform.
                  </p>
                  <p className="text-green-300 mb-2">
                    <strong>Marketplace Health:</strong> {metrics.totalListings > 0 ? ((metrics.completedTransactions / metrics.totalListings) * 100).toFixed(0) : '0'}% 
                    transaction completion rate indicates marketplace trust.
                  </p>
                </div>
                <div>
                  <p className="text-purple-300 mb-2">
                    <strong>Community Activity:</strong> Average of {(metrics.totalPosts / Math.max(metrics.totalUsers, 1)).toFixed(1)} posts per user 
                    shows active content creation.
                  </p>
                  <p className="text-orange-300">
                    <strong>Event Participation:</strong> {metrics.totalEvents} events created with {metrics.eventsAttended} total attendances.
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-400">Failed to load metrics data</p>
            <button 
              onClick={() => refetch()}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
