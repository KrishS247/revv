import { useAuth } from '@getmocha/users-service/react';
import { useSearchParams } from 'react-router';
import { useState } from 'react';
import { Plus, Image, Tag, Filter } from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import PostCard from '@/react-app/components/PostCard';
import { useApi, apiPost } from '@/react-app/hooks/useApi';
import { Post, CreatePostRequest } from '@/shared/types';
import AuthModal from '@/react-app/components/AuthModal';

export default function Feed() {
  const { user, isPending } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [postContent, setPostContent] = useState('');
  const [carTags, setCarTags] = useState('');
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Get hashtag filter from URL
  const hashtagFilter = searchParams.get('hashtag');

  // Build API URL with optional hashtag filter
  const apiUrl = hashtagFilter ? `/api/posts?hashtag=${encodeURIComponent(hashtagFilter)}` : '/api/posts';
  const { data: posts, loading, error, refetch } = useApi<Post[]>(apiUrl, [hashtagFilter]);

  // For authenticated users, don't redirect away from feed
  // For unauthenticated users, allow browsing but show login prompts for interactions

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages = Array.from(files).slice(0, 4 - selectedImages.length); // Max 4 images
      setSelectedImages(prev => [...prev, ...newImages]);
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (images: File[]): Promise<string[]> => {
    setUploadingImages(true);
    try {
      // In a real app, you'd upload to Cloudflare Images, AWS S3, or similar
      // For now, we'll create data URLs as placeholders
      const imageUrls = await Promise.all(
        images.map(async (file) => {
          return new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
        })
      );
      return imageUrls;
    } finally {
      setUploadingImages(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!postContent.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      let imageUrls: string[] = [];
      if (selectedImages.length > 0) {
        imageUrls = await uploadImages(selectedImages);
      }

      const postData: CreatePostRequest = {
        content: postContent.trim(),
        image_urls: imageUrls.length > 0 ? imageUrls : undefined,
        car_tags: carTags ? carTags.split(',').map(tag => tag.trim()).filter(Boolean) : undefined,
      };

      await apiPost('/api/posts', postData);
      setPostContent('');
      setCarTags('');
      setSelectedImages([]);
      setShowCreatePost(false);
      refetch();
    } catch (error) {
      console.error('Failed to create post:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHashtagClick = (hashtag: string) => {
    setSearchParams({ hashtag });
  };

  const clearHashtagFilter = () => {
    setSearchParams({});
  };

  const handleLoginPrompt = () => {
    setShowAuthModal(true);
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Hashtag Filter Display */}
        {hashtagFilter && (
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Filter className="w-5 h-5 text-purple-400" />
                <span className="text-white font-medium">
                  Showing posts tagged with: 
                  <span className="ml-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 px-3 py-1 rounded-full text-sm text-purple-300">
                    #{hashtagFilter}
                  </span>
                </span>
              </div>
              <button
                onClick={clearHashtagFilter}
                className="text-gray-400 hover:text-white text-sm underline"
              >
                Show All Posts
              </button>
            </div>
          </div>
        )}

        {/* Create Post Section - Show for all users but require auth to interact */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
          {!showCreatePost ? (
            <button
              onClick={() => user ? setShowCreatePost(true) : setShowAuthModal(true)}
              className="w-full flex items-center space-x-3 p-3 text-left text-gray-400 hover:text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                {user?.google_user_data.picture ? (
                  <img 
                    src={user.google_user_data.picture} 
                    alt="Your avatar" 
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                    {user ? (user.google_user_data.given_name?.charAt(0) || user.email.charAt(0).toUpperCase()) : '?'}
                  </span>
                )}
              </div>
              <span className="flex-1">
                {user ? "Share something with the community..." : "Log in to share with the community..."}
              </span>
              <Plus className="w-5 h-5" />
            </button>
          ) : (
            <form onSubmit={handleCreatePost} className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  {user?.google_user_data.picture ? (
                    <img 
                      src={user.google_user_data.picture} 
                      alt="Your avatar" 
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                      {user?.google_user_data.given_name?.charAt(0) || user?.email.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <span className="text-white font-medium">
                    {user?.google_user_data.name || user?.email}
                  </span>
                </div>
              </div>

              <textarea
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="What's happening in your car world? Share photos, videos, or thoughts..."
                className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                rows={4}
                maxLength={2000}
              />

              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={carTags}
                  onChange={(e) => setCarTags(e.target.value)}
                  placeholder="Add hashtags (e.g., #BMW #M3 #Turbo #CarShow)"
                  className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                />
              </div>

              {/* Image Preview */}
              {selectedImages.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {selectedImages.map((image, index) => (
                    <div key={index} className="relative">
                      <img
                        src={URL.createObjectURL(image)}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 text-gray-400 hover:text-gray-300 text-sm cursor-pointer">
                    <Image className="w-4 h-4" />
                    <span>Add Photos{selectedImages.length > 0 ? ` (${selectedImages.length}/4)` : ''}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      className="hidden"
                      disabled={selectedImages.length >= 4}
                    />
                  </label>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreatePost(false);
                      setPostContent('');
                      setCarTags('');
                      setSelectedImages([]);
                    }}
                    className="px-4 py-2 text-gray-400 hover:text-gray-300 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!postContent.trim() || isSubmitting || uploadingImages}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-2 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadingImages ? 'Uploading...' : isSubmitting ? 'Posting...' : 'Post'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Posts Feed */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-xl border border-gray-700 p-4 animate-pulse">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-gray-700 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-700 rounded mb-2"></div>
                    <div className="h-3 bg-gray-700 rounded w-24"></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-700 rounded"></div>
                  <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                </div>
                <div className="h-64 bg-gray-700 rounded-lg mt-4"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-red-400 mb-4">Failed to load posts</p>
            <button
              onClick={refetch}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : posts && posts.length > 0 ? (
          <div className="space-y-6">
            {posts.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                currentUser={user}
                onHashtagClick={handleHashtagClick}
                onLoginPrompt={handleLoginPrompt}
                onRefresh={refetch}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-8">
              <h3 className="text-xl font-bold text-white mb-2">
                {hashtagFilter ? `No posts found for #${hashtagFilter}` : 'No posts yet!'}
              </h3>
              <p className="text-gray-400 mb-4">
                {hashtagFilter 
                  ? `Try browsing other hashtags or create the first post with #${hashtagFilter}`
                  : 'Be the first to share something with the community.'
                }
              </p>
              {!hashtagFilter && (
                <button
                  onClick={() => user ? setShowCreatePost(true) : setShowAuthModal(true)}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-2 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  {user ? 'Create First Post' : 'Log In to Create Post'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Auth Modal */}
        <AuthModal 
          isOpen={showAuthModal} 
          onClose={() => setShowAuthModal(false)} 
        />
      </div>
    </Layout>
  );
}
