import { useAuth } from '@getmocha/users-service/react';
import { useState } from 'react';
import { Trophy, Crown, Medal, Award, Filter, Calendar, ShoppingBag } from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi } from '@/react-app/hooks/useApi';
import ReputationBadge from '@/react-app/components/ReputationBadge';
import { formatDistanceToNow } from 'date-fns';

interface LeaderboardUser {
  user_id: string;
  username: string;
  profile_image_url: string | null;
  reputation_score: number;
  rank: number;
}

interface ReputationActivity {
  id: number;
  user_id: string;
  username: string;
  event_type: string;
  points: number;
  reference_id: number | null;
  reference_type: string | null;
  created_at: string;
}

export default function ReputationLeaderboard() {
  const { user } = useAuth();
  const [timeframe, setTimeframe] = useState('all');
  
  const { data: leaderboard, loading: leaderboardLoading } = useApi<LeaderboardUser[]>(
    '/api/reputation/leaderboard',
    [timeframe]
  );

  const { data: recentActivity, loading: activityLoading } = useApi<ReputationActivity[]>(
    '/api/reputation/recent-activity',
    []
  );

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-6 h-6 text-yellow-400" />;
      case 2: return <Medal className="w-6 h-6 text-gray-300" />;
      case 3: return <Award className="w-6 h-6 text-orange-400" />;
      default: return <span className="w-6 h-6 flex items-center justify-center text-gray-400 font-bold">#{rank}</span>;
    }
  };

  const getActivityIcon = (eventType: string) => {
    switch (eventType) {
      case 'event_hosted':
      case 'event_attended':
        return <Calendar className="w-4 h-4 text-purple-400" />;
      case 'marketplace_sale':
      case 'marketplace_purchase':
        return <ShoppingBag className="w-4 h-4 text-green-400" />;
      default:
        return <Trophy className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getActivityDescription = (activity: ReputationActivity) => {
    switch (activity.event_type) {
      case 'event_hosted':
        return 'hosted an event';
      case 'event_attended':
        return 'attended an event';
      case 'marketplace_sale':
        return 'completed a marketplace sale';
      case 'marketplace_purchase':
        return 'made a marketplace purchase';
      default:
        return 'earned reputation';
    }
  };

  const timeframes = [
    { value: 'all', label: 'All Time' },
    { value: 'month', label: 'This Month' },
    { value: 'week', label: 'This Week' }
  ];

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-4 rounded-2xl w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Reputation Leaderboard</h1>
          <p className="text-gray-300 max-w-2xl mx-auto">
            Discover the most trusted members of our community. Reputation is earned through 
            real engagement - hosting events, attending gatherings, and completing marketplace transactions.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-2 bg-gray-800 rounded-xl border border-gray-700 p-1">
            <Filter className="w-4 h-4 text-gray-400 ml-2" />
            {timeframes.map((tf) => (
              <button
                key={tf.value}
                onClick={() => setTimeframe(tf.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  timeframe === tf.value
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-gray-700'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Leaderboard */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-bold text-white">Top Contributors</h2>
              </div>
              
              {leaderboardLoading ? (
                <div className="p-6 space-y-4">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 animate-pulse">
                      <div className="w-8 h-8 bg-gray-700 rounded"></div>
                      <div className="w-12 h-12 bg-gray-700 rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-700 rounded mb-2"></div>
                        <div className="h-3 bg-gray-700 rounded w-24"></div>
                      </div>
                      <div className="w-20 h-6 bg-gray-700 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : leaderboard && leaderboard.length > 0 ? (
                <div className="divide-y divide-gray-700">
                  {leaderboard.map((member) => (
                    <div 
                      key={member.user_id}
                      className={`p-6 flex items-center space-x-4 hover:bg-gray-700/30 transition-colors ${
                        member.user_id === user?.id ? 'bg-purple-600/10 border-l-4 border-purple-500' : ''
                      }`}
                    >
                      <div className="flex items-center justify-center w-8">
                        {getRankIcon(member.rank)}
                      </div>
                      
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                        {member.profile_image_url ? (
                          <img 
                            src={member.profile_image_url} 
                            alt={member.username || 'User'} 
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                            {(member.username || 'U').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-white">
                            {member.username || 'Anonymous User'}
                          </h3>
                          {member.user_id === user?.id && (
                            <span className="bg-purple-600/20 text-purple-300 px-2 py-1 rounded text-xs font-medium">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-gray-400 text-sm">
                          Rank #{member.rank}
                        </p>
                      </div>
                      
                      <ReputationBadge 
                        score={member.reputation_score} 
                        size="md" 
                        showLabel={false}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center">
                  <p className="text-gray-400">No reputation data available yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity & Info */}
          <div className="space-y-6">
            {/* How REP Works */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <h3 className="text-lg font-bold text-white mb-4">How REP Works</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-purple-400" />
                    <span className="text-gray-300">Host Event</span>
                  </div>
                  <span className="text-purple-400 font-semibold">+10 REP</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-blue-400" />
                    <span className="text-gray-300">Attend Event</span>
                  </div>
                  <span className="text-blue-400 font-semibold">+5 REP</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShoppingBag className="w-4 h-4 text-green-400" />
                    <span className="text-gray-300">Complete Sale</span>
                  </div>
                  <span className="text-green-400 font-semibold">+15 REP</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShoppingBag className="w-4 h-4 text-orange-400" />
                    <span className="text-gray-300">Make Purchase</span>
                  </div>
                  <span className="text-orange-400 font-semibold">+3 REP</span>
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-blue-300 text-xs">
                  <strong>Note:</strong> Social interactions like likes, comments, and follows 
                  don't affect REP scores. Only real community engagement counts.
                </p>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              <div className="p-4 border-b border-gray-700">
                <h3 className="text-lg font-bold text-white">Recent Activity</h3>
              </div>
              
              {activityLoading ? (
                <div className="p-4 space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-3 animate-pulse">
                      <div className="w-8 h-8 bg-gray-700 rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-700 rounded mb-1"></div>
                        <div className="h-2 bg-gray-700 rounded w-2/3"></div>
                      </div>
                      <div className="w-12 h-4 bg-gray-700 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : recentActivity && recentActivity.length > 0 ? (
                <div className="divide-y divide-gray-700">
                  {recentActivity.slice(0, 10).map((activity) => (
                    <div key={activity.id} className="p-4 flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                        {getActivityIcon(activity.event_type)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm">
                          <span className="font-medium">{activity.username || 'Someone'}</span>
                          <span className="text-gray-300 ml-1">
                            {getActivityDescription(activity)}
                          </span>
                        </p>
                        <p className="text-gray-400 text-xs">
                          {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <span className="text-green-400 font-semibold text-sm">
                          +{activity.points}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center">
                  <p className="text-gray-400 text-sm">No recent activity</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
