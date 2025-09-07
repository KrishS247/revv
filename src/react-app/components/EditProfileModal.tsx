import { useState } from 'react';
import { X, Camera } from 'lucide-react';
import { UpdateProfileRequest } from '@/shared/types';
import { apiPost } from '@/react-app/hooks/useApi';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentProfile: {
    username?: string;
    bio?: string;
    location?: string;
    favorite_car_brands?: string;
    profile_image_url?: string;
    cover_image_url?: string;
  };
}

export default function EditProfileModal({ 
  isOpen, 
  onClose, 
  onSuccess, 
  currentProfile 
}: EditProfileModalProps) {
  const [formData, setFormData] = useState({
    username: currentProfile.username || '',
    bio: currentProfile.bio || '',
    location: currentProfile.location || '',
    profile_image_url: currentProfile.profile_image_url || '',
    cover_image_url: currentProfile.cover_image_url || '',
    favorite_car_brands: currentProfile.favorite_car_brands 
      ? JSON.parse(currentProfile.favorite_car_brands).join(', ')
      : '',
  });

  const [profilePreview, setProfilePreview] = useState<string>('');
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleProfileImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setProfilePreview(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCoverImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setCoverPreview(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      // Convert images to data URLs for demo purposes
      // In production, upload to Cloudflare Images or similar service
      let profile_image_url = formData.profile_image_url;
      let cover_image_url = formData.cover_image_url;

      if (profilePreview) {
        profile_image_url = profilePreview;
      }
      if (coverPreview) {
        cover_image_url = coverPreview;
      }

      const profileData: UpdateProfileRequest = {
        username: formData.username.trim() || undefined,
        bio: formData.bio.trim() || undefined,
        location: formData.location.trim() || undefined,
        profile_image_url: profile_image_url || undefined,
        favorite_car_brands: formData.favorite_car_brands 
          ? formData.favorite_car_brands.split(',').map((brand: string) => brand.trim()).filter(Boolean)
          : undefined,
      };

      // Note: cover_image_url would need to be added to the UpdateProfileRequest schema
      await apiPost('/api/profile', {
        ...profileData,
        cover_image_url: cover_image_url || undefined,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to update profile:', error);
      alert('Failed to update profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 rounded-xl border border-gray-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Edit Profile</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Cover Image */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Cover Image
              </label>
              <div className="relative">
                <div className="h-32 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-lg overflow-hidden">
                  {coverPreview || formData.cover_image_url ? (
                    <img
                      src={coverPreview || formData.cover_image_url}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-600/30 via-gray-800 to-pink-600/30" />
                  )}
                </div>
                <label className="absolute top-2 right-2 bg-gray-800/80 backdrop-blur-sm text-white p-2 rounded-lg cursor-pointer hover:bg-gray-700/80 transition-colors">
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverImageSelect}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-gray-400 text-xs mt-1">
                Recommended: 1200x300px or similar aspect ratio
              </p>
            </div>

            {/* Profile Image */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Profile Picture
              </label>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center overflow-hidden">
                    {profilePreview || formData.profile_image_url ? (
                      <img
                        src={profilePreview || formData.profile_image_url}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-white text-2xl font-bold">
                        {formData.username.charAt(0).toUpperCase() || 'U'}
                      </span>
                    )}
                  </div>
                  <label className="absolute -bottom-1 -right-1 bg-purple-600 text-white p-1 rounded-full cursor-pointer hover:bg-purple-700 transition-colors">
                    <Camera className="w-3 h-3" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfileImageSelect}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="text-sm text-gray-400">
                  <p>Upload a new profile picture</p>
                  <p>Recommended: 400x400px square image</p>
                </div>
              </div>
            </div>

            {/* Basic Info */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your username"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="City, State"
                />
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                rows={4}
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                placeholder="Tell the community about yourself and your passion for cars..."
                maxLength={500}
              />
              <div className="text-right text-gray-400 text-xs mt-1">
                {formData.bio.length}/500
              </div>
            </div>

            {/* Favorite Car Brands */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Favorite Car Brands
              </label>
              <input
                type="text"
                value={formData.favorite_car_brands}
                onChange={(e) => setFormData({ ...formData, favorite_car_brands: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="e.g., BMW, Porsche, Ferrari (comma-separated)"
              />
              <p className="text-gray-400 text-xs mt-1">
                Separate multiple brands with commas
              </p>
            </div>

            {/* Image URLs (Alternative to file upload) */}
            <div className="border-t border-gray-700 pt-6">
              <h4 className="text-sm font-medium text-gray-300 mb-4">
                Or provide image URLs
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Profile Image URL
                  </label>
                  <input
                    type="url"
                    value={formData.profile_image_url}
                    onChange={(e) => setFormData({ ...formData, profile_image_url: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="https://example.com/profile.jpg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Cover Image URL
                  </label>
                  <input
                    type="url"
                    value={formData.cover_image_url}
                    onChange={(e) => setFormData({ ...formData, cover_image_url: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="https://example.com/cover.jpg"
                  />
                </div>
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex space-x-3 pt-6 border-t border-gray-700">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-700 text-white py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
