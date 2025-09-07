import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { 
  Car, 
  Calendar, 
  MapPin, 
  Users, 
  UserPlus, 
  Trophy, 
  Settings,
  Plus,
  Edit,
  Camera,
  Heart,
  ShoppingBag
} from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi } from '@/react-app/hooks/useApi';
import { UserProfile, UserCar, Event } from '@/shared/types';
import AuthModal from '@/react-app/components/AuthModal';
import ReputationBadge from '@/react-app/components/ReputationBadge';
import ReputationTooltip from '@/react-app/components/ReputationTooltip';
import { ReputationProgress } from '@/react-app/components/ReputationBadge';
import AddCarModal from '@/react-app/components/AddCarModal';
import EditProfileModal from '@/react-app/components/EditProfileModal';

export default function Garage() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAddCarModal, setShowAddCarModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);

  const { data: profile, loading: profileLoading, refetch: refetchProfile } = useApi<UserProfile>(
    user ? `/api/profile/${user.id}` : '',
    [user?.id]
  );

  const { data: cars, loading: carsLoading, refetch: refetchCars } = useApi<UserCar[]>(
    user ? `/api/garage/cars` : '',
    [user?.id]
  );

  const { data: stats, loading: statsLoading } = useApi<{
    followers: number;
    following: number; 
    posts: number;
    eventsHosted: number;
    eventsAttended: number;
  }>(
    user ? `/api/garage/stats` : '',
    [user?.id]
  );

  const { data: recentEvents, loading: eventsLoading } = useApi<Event[]>(
    user ? `/api/garage/recent-events` : '',
    [user?.id]
  );

  useEffect(() => {
    if (!isPending && !user) {
      // Don't auto-redirect, show unauthenticated view
    }
  }, [user, isPending, navigate]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  // Unauthenticated view
  if (!user) {
    return (
      <Layout>
        <div className="min-h-[80vh] flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-6 rounded-2xl w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <Car className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-4">Your Garage Awaits</h1>
            <p className="text-gray-300 mb-8 leading-relaxed">
              Log in or create an account to start your journey. Build your car collection, 
              track your reputation, and connect with the community.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => setShowAuthModal(true)}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
              >
                Get Started
              </button>
              <p className="text-gray-400 text-sm">
                Join thousands of car enthusiasts today
              </p>
            </div>
          </div>
        </div>
        <AuthModal 
          isOpen={showAuthModal} 
          onClose={() => setShowAuthModal(false)} 
        />
      </Layout>
    );
  }

  const displayName = profile?.username || user.google_user_data.name || user.email;
  const isLoading = profileLoading || carsLoading || statsLoading || eventsLoading;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        {isLoading ? (
          <div className="animate-pulse space-y-6">
            {/* Header skeleton */}
            <div className="bg-gray-800 rounded-xl h-64"></div>
            {/* Stats skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-gray-800 rounded-xl h-20"></div>
              ))}
            </div>
            {/* Content skeleton */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-gray-800 rounded-xl h-96"></div>
              <div className="bg-gray-800 rounded-xl h-96"></div>
            </div>
          </div>
        ) : (
          <>
            {/* Header Section */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-6">
              {/* Cover Image */}
              <div className="relative h-48 bg-gradient-to-r from-purple-600/20 to-pink-600/20">
                {profile?.cover_image_url ? (
                  <img
                    src={profile.cover_image_url}
                    alt="Cover"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-600/30 via-gray-800 to-pink-600/30" />
                )}
                
                {/* Edit Cover Button */}
                <button 
                  onClick={() => setShowEditProfileModal(true)}
                  className="absolute top-4 right-4 bg-gray-800/80 backdrop-blur-sm text-white p-2 rounded-lg hover:bg-gray-700/80 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {/* Profile Info */}
              <div className="p-6 -mt-16 relative">
                <div className="flex flex-col md:flex-row md:items-end space-y-4 md:space-y-0 md:space-x-6">
                  {/* Profile Picture */}
                  <div className="relative">
                    <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center border-4 border-gray-800 relative">
                      {user.google_user_data.picture ? (
                        <img 
                          src={user.google_user_data.picture} 
                          alt={displayName} 
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-3xl font-bold leading-none flex items-center justify-center w-full h-full">
                          {displayName.charAt(0).toUpperCase()}
                        </span>
                      )}
                      {/* Verification Badge */}
                      {profile?.is_verified && (
                        <div className="absolute -bottom-1 -right-1 bg-green-500 p-1 rounded-full border-2 border-gray-800">
                          <div className="w-3 h-3 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* User Info */}
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h1 className="text-2xl font-bold text-white">{displayName}</h1>
                      <ReputationTooltip score={profile?.reputation_score || 0} userId={user.id}>
                        <ReputationBadge 
                          score={profile?.reputation_score || 0} 
                          size="lg"
                          interactive={true}
                        />
                      </ReputationTooltip>
                    </div>
                    
                    <p className="text-gray-400 mb-2">@{profile?.username || 'user'}</p>
                    
                    {profile?.bio && (
                      <p className="text-gray-300 mb-3 max-w-md">{profile.bio}</p>
                    )}

                    <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                      {profile?.location && (
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-4 h-4" />
                          <span>{profile.location}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>Joined {new Date(user.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Edit Button */}
                  <button 
                    onClick={() => setShowEditProfileModal(true)}
                    className="bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center space-x-2"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Reputation Progress */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                <Trophy className="w-6 h-6 text-yellow-400" />
                <span>Reputation Progress</span>
              </h2>
              <ReputationProgress score={profile?.reputation_score || 0} />
              
              <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-gray-700/50 rounded-lg p-3">
                  <div className="text-purple-400 font-semibold">+10 REP</div>
                  <div className="text-gray-300 text-sm">Host Event</div>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-3">
                  <div className="text-blue-400 font-semibold">+5 REP</div>
                  <div className="text-gray-300 text-sm">Attend Event</div>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-3">
                  <div className="text-green-400 font-semibold">+15 REP</div>
                  <div className="text-gray-300 text-sm">Complete Sale</div>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-3">
                  <div className="text-orange-400 font-semibold">+3 REP</div>
                  <div className="text-gray-300 text-sm">Make Purchase</div>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">{stats?.followers || 0}</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <Users className="w-4 h-4" />
                  <span>Followers</span>
                </div>
              </div>
              
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">{stats?.following || 0}</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <UserPlus className="w-4 h-4" />
                  <span>Following</span>
                </div>
              </div>

              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">{stats?.posts || 0}</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <Heart className="w-4 h-4" />
                  <span>Posts</span>
                </div>
              </div>

              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">{stats?.eventsHosted || 0}</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>Events Hosted</span>
                </div>
              </div>

              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">0</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Listings</span>
                </div>
              </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* My Garage */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                    <Car className="w-6 h-6" />
                    <span>My Garage</span>
                  </h2>
                  <button 
                    onClick={() => setShowAddCarModal(true)}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-2 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {cars && cars.length > 0 ? (
                  <div className="space-y-4">
                    {cars.map((car) => (
                      <div key={car.id} className="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors">
                        <div className="flex items-center space-x-4">
                          <div className="w-16 h-16 bg-gray-600 rounded-lg overflow-hidden">
                            {car.images && JSON.parse(car.images).length > 0 ? (
                              <img
                                src={JSON.parse(car.images)[0]}
                                alt={`${car.year} ${car.make} ${car.model}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Car className="w-8 h-8 text-gray-500" />
                              </div>
                            )}
                          </div>
                          
                          <div className="flex-1">
                            <h3 className="font-semibold text-white">
                              {car.year} {car.make} {car.model}
                            </h3>
                            {car.variant && (
                              <p className="text-gray-400 text-sm">{car.variant}</p>
                            )}
                            {car.mods && JSON.parse(car.mods).length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {JSON.parse(car.mods).slice(0, 3).map((mod: string, index: number) => (
                                  <span
                                    key={index}
                                    className="bg-purple-600/20 text-purple-300 px-2 py-1 rounded text-xs"
                                  >
                                    {mod}
                                  </span>
                                ))}
                                {JSON.parse(car.mods).length > 3 && (
                                  <span className="text-gray-400 text-xs">
                                    +{JSON.parse(car.mods).length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <button className="text-gray-400 hover:text-white">
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Car className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">No cars in your garage yet</h3>
                    <p className="text-gray-400 mb-4">Add your first car to start building your collection</p>
                    <button 
                      onClick={() => setShowAddCarModal(true)}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
                    >
                      Add First Car
                    </button>
                  </div>
                )}
              </div>

              {/* Events History */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center space-x-2">
                  <Calendar className="w-6 h-6" />
                  <span>Events History</span>
                </h2>

                {recentEvents && recentEvents.length > 0 ? (
                  <div className="space-y-4">
                    {recentEvents.map((event) => (
                      <div key={event.id} className="bg-gray-700 rounded-lg p-4">
                        <div className="flex items-start space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                            <Calendar className="w-6 h-6 text-white" />
                          </div>
                          
                          <div className="flex-1">
                            <h3 className="font-semibold text-white">{event.title}</h3>
                            <p className="text-gray-400 text-sm mb-2">
                              {new Date(event.date_time).toLocaleDateString()}
                            </p>
                            <p className="text-gray-300 text-sm line-clamp-2">
                              {event.description}
                            </p>
                            
                            <div className="flex items-center space-x-2 mt-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                event.user_id === user.id 
                                  ? 'bg-green-600/20 text-green-400' 
                                  : 'bg-blue-600/20 text-blue-400'
                              }`}>
                                {event.user_id === user.id ? 'Hosted' : 'Attended'}
                              </span>
                              <span className="text-gray-500 text-xs">
                                {event.location}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">No events yet</h3>
                    <p className="text-gray-400 mb-4">Start hosting or attending events to build your reputation</p>
                    <button 
                      onClick={() => navigate('/events')}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
                    >
                      Discover Events
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Add Car Modal */}
        <AddCarModal
          isOpen={showAddCarModal}
          onClose={() => setShowAddCarModal(false)}
          onSuccess={() => {
            refetchCars();
            setShowAddCarModal(false);
          }}
        />

        {/* Edit Profile Modal */}
        <EditProfileModal
          isOpen={showEditProfileModal}
          onClose={() => setShowEditProfileModal(false)}
          onSuccess={() => {
            refetchProfile();
            setShowEditProfileModal(false);
          }}
          currentProfile={{
            username: profile?.username || undefined,
            bio: profile?.bio || undefined,
            location: profile?.location || undefined,
            favorite_car_brands: profile?.favorite_car_brands || undefined,
            profile_image_url: user?.google_user_data?.picture || undefined,
            cover_image_url: profile?.cover_image_url || undefined,
          }}
        />
      </div>
    </Layout>
  );
}
