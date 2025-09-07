import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { MapPin, Car, Calendar, ShoppingBag, Heart, Settings } from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi, apiPost } from '@/react-app/hooks/useApi';
import { UserProfile, UpdateProfileRequest } from '@/shared/types';
import ReputationBadge from '@/react-app/components/ReputationBadge';
import ReputationTooltip from '@/react-app/components/ReputationTooltip';

export default function Profile() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [favoriteCarBrands, setFavoriteCarBrands] = useState('');

  const { data: profile, loading, refetch } = useApi<UserProfile>(
    user ? `/api/profile/${user.id}` : '',
    [user?.id]
  );

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
    }
  }, [user, isPending, navigate]);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username || '');
      setBio(profile.bio || '');
      setLocation(profile.location || '');
      const brands = profile.favorite_car_brands ? JSON.parse(profile.favorite_car_brands) : [];
      setFavoriteCarBrands(brands.join(', '));
    }
  }, [profile]);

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const profileData: UpdateProfileRequest = {
        username: username.trim() || undefined,
        bio: bio.trim() || undefined,
        location: location.trim() || undefined,
        favorite_car_brands: favoriteCarBrands 
          ? favoriteCarBrands.split(',').map(brand => brand.trim()).filter(Boolean)
          : undefined,
      };

      await apiPost('/api/profile', profileData);
      setIsEditing(false);
      refetch();
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (profile) {
      setUsername(profile.username || '');
      setBio(profile.bio || '');
      setLocation(profile.location || '');
      const brands = profile.favorite_car_brands ? JSON.parse(profile.favorite_car_brands) : [];
      setFavoriteCarBrands(brands.join(', '));
    }
  };

  const displayName = profile?.username || user.google_user_data.name || user.email;
  const favoriteCarBrandsList = profile?.favorite_car_brands 
    ? JSON.parse(profile.favorite_car_brands) 
    : [];

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-6">
        {loading ? (
          <div className="animate-pulse">
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-6">
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-gray-700 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-6 bg-gray-700 rounded mb-2"></div>
                  <div className="h-4 bg-gray-700 rounded w-2/3"></div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Profile Header */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-6">
              {/* Cover Area */}
              <div className="h-32 bg-gradient-to-r from-purple-600/20 to-pink-600/20 relative">
                <div className="absolute top-4 right-4">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="bg-gray-800/80 backdrop-blur-sm text-white p-2 rounded-lg hover:bg-gray-700/80 transition-colors flex items-center space-x-2"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="text-sm">Edit Profile</span>
                  </button>
                </div>
              </div>

              {/* Profile Info */}
              <div className="p-6 -mt-10 relative">
                <div className="flex flex-col md:flex-row md:items-end space-y-4 md:space-y-0 md:space-x-6">
                  {/* Profile Picture */}
                  <div className="relative">
                    <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center border-4 border-gray-800">
                      {user.google_user_data.picture ? (
                        <img 
                          src={user.google_user_data.picture} 
                          alt={displayName} 
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-2xl font-bold leading-none flex items-center justify-center w-full h-full">
                          {displayName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Basic Info */}
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-1">
                      <h1 className="text-2xl font-bold text-white">{displayName}</h1>
                      <ReputationTooltip score={profile?.reputation_score || 0} userId={user.id}>
                        <ReputationBadge 
                          score={profile?.reputation_score || 0} 
                          size="md"
                          interactive={true}
                        />
                      </ReputationTooltip>
                    </div>
                    <p className="text-gray-400 mb-2">{user.email}</p>
                    
                    {profile?.bio && (
                      <p className="text-gray-300 mb-3">{profile.bio}</p>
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
                </div>

                {/* Favorite Car Brands */}
                {favoriteCarBrandsList.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-700">
                    <h3 className="text-white font-semibold mb-3 flex items-center space-x-2">
                      <Car className="w-5 h-5" />
                      <span>Favorite Car Brands</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {favoriteCarBrandsList.map((brand: string, index: number) => (
                        <span
                          key={index}
                          className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 px-3 py-1 rounded-full text-sm text-purple-300"
                        >
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">0</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <Heart className="w-4 h-4" />
                  <span>Posts</span>
                </div>
              </div>
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">0</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Listings</span>
                </div>
              </div>
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">0</div>
                <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>Events</span>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <h2 className="text-xl font-bold text-white mb-4">Recent Activity</h2>
              <div className="text-center py-8">
                <p className="text-gray-400">No recent activity</p>
              </div>
            </div>
          </>
        )}

        {/* Edit Profile Modal */}
        {isEditing && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 w-full max-w-md">
              <h2 className="text-xl font-bold text-white mb-4">Edit Profile</h2>
              
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your username"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                    placeholder="Tell us about yourself and your passion for cars"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your location"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Favorite Car Brands
                  </label>
                  <input
                    type="text"
                    value={favoriteCarBrands}
                    onChange={(e) => setFavoriteCarBrands(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="e.g., BMW, Porsche, Ferrari (comma-separated)"
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 bg-gray-700 text-white py-2 rounded-lg font-medium hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
