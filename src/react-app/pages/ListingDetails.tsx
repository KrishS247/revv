import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '@getmocha/users-service/react';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Eye, 
  MessageCircle, 
  DollarSign, 
  ShoppingCart,
  Star,
  Shield,
  Flag,
  ChevronLeft,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi, apiPost } from '@/react-app/hooks/useApi';
import { MarketplaceListing } from '@/shared/types';
import ReputationBadge from '@/react-app/components/ReputationBadge';
import ReputationTooltip from '@/react-app/components/ReputationTooltip';
import ReportModal from '@/react-app/components/ReportModal';
import { formatDistanceToNow } from 'date-fns';

export default function ListingDetails() {
  const { listingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showReportModal, setShowReportModal] = useState(false);

  const { data: listing, loading, error } = useApi<MarketplaceListing | null>(
    listingId ? `/api/marketplace/${listingId}` : '',
    [listingId]
  );

  useEffect(() => {
    // Increment view count when listing loads
    if (listingId && user) {
      fetch(`/api/marketplace/${listingId}/view`, { method: 'POST' });
    }
  }, [listingId, user]);

  if (loading) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded w-1/4 mb-6"></div>
            <div className="grid lg:grid-cols-2 gap-8">
              <div className="aspect-square bg-gray-700 rounded-xl"></div>
              <div className="space-y-6">
                <div className="h-8 bg-gray-700 rounded"></div>
                <div className="h-4 bg-gray-700 rounded w-1/3"></div>
                <div className="h-24 bg-gray-700 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !listing) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-white mb-4">Listing Not Found</h2>
            <p className="text-gray-400 mb-6">The listing you're looking for doesn't exist or has been removed.</p>
            <button
              onClick={() => navigate('/marketplace')}
              className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Back to Marketplace
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  const images = listing.images ? JSON.parse(listing.images) : [];
  const hashtags = listing.hashtags ? JSON.parse(listing.hashtags) : [];
  const price = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: listing.currency,
  }).format(listing.price / 100);

  const isVerifiedSeller = (listing.reputation_score || 0) >= 100;
  const isOwnListing = user?.id === listing.user_id;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleMakeOffer = () => {
    // This would open a make offer modal in the future
    alert('Make Offer feature coming soon! For now, message the seller.');
  };

  const handleBuyNow = () => {
    // This would integrate with Stripe in the future
    alert('Buy Now feature coming soon! Stripe integration required.');
  };

  const handleMessageSeller = async () => {
    if (!user) {
      return;
    }

    try {
      // Create or get conversation with seller
      const response = await apiPost('/api/conversations', {
        other_user_id: listing.user_id
      }) as { conversation_id: number };
      
      if (response.conversation_id) {
        navigate(`/messages?conversation=${response.conversation_id}`);
      }
    } catch (error) {
      console.error('Failed to start conversation:', error);
      alert('Failed to start conversation. Please try again.');
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'excellent': return 'text-green-400 bg-green-400/10';
      case 'good': return 'text-blue-400 bg-blue-400/10';
      case 'fair': return 'text-yellow-400 bg-yellow-400/10';
      case 'poor': return 'text-red-400 bg-red-400/10';
      default: return 'text-gray-400 bg-gray-400/10';
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Back Button */}
        <button
          onClick={() => navigate('/marketplace')}
          className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Marketplace</span>
        </button>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square bg-gray-800 rounded-xl overflow-hidden">
              {images.length > 0 ? (
                <>
                  <img
                    src={images[currentImageIndex]}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 bg-black/60 backdrop-blur-sm text-white p-2 rounded-full hover:bg-black/80 transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-black/60 backdrop-blur-sm text-white p-2 rounded-full hover:bg-black/80 transition-colors"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full text-white text-sm">
                        {currentImageIndex + 1} / {images.length}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <ShoppingCart className="w-16 h-16 mx-auto mb-4" />
                    <p>No images available</p>
                  </div>
                </div>
              )}

              {/* Report Button */}
              <button
                onClick={() => setShowReportModal(true)}
                className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm text-white p-2 rounded-full hover:bg-red-600/80 transition-colors"
                title="Report listing"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>

            {/* Thumbnail Gallery */}
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {images.slice(0, 4).map((image: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                      currentImageIndex === index
                        ? 'border-purple-500'
                        : 'border-gray-600 hover:border-gray-500'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${listing.title} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
                {images.length > 4 && (
                  <div className="aspect-square bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 text-sm">
                    +{images.length - 4} more
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Listing Details */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-white mb-2">{listing.title}</h1>
                  <div className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {price}
                  </div>
                </div>
                {isVerifiedSeller && (
                  <div className="bg-green-500/10 border border-green-500/30 px-3 py-1 rounded-full flex items-center space-x-2">
                    <Shield className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 text-sm font-medium">Verified Seller</span>
                  </div>
                )}
              </div>

              {/* Category and Condition */}
              <div className="flex flex-wrap gap-3 mb-4">
                <span className="bg-purple-600/20 text-purple-300 px-3 py-1 rounded-full text-sm font-medium">
                  {listing.category.charAt(0).toUpperCase() + listing.category.slice(1)}
                  {listing.subcategory && ` • ${listing.subcategory}`}
                </span>
                
                <span className="bg-blue-600/20 text-blue-300 px-3 py-1 rounded-full text-sm font-medium">
                  {listing.condition_type ? listing.condition_type.charAt(0).toUpperCase() + listing.condition_type.slice(1) : 'Unknown'}
                </span>
                
                {listing.condition_rating && (
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getConditionColor(listing.condition_rating)}`}>
                    {listing.condition_rating.charAt(0).toUpperCase() + listing.condition_rating.slice(1)} Condition
                  </span>
                )}
              </div>

              {/* Vehicle Details */}
              {(listing.make || listing.model || listing.year) && (
                <div className="text-gray-300 mb-4">
                  <strong>Fits:</strong> {[listing.year, listing.make, listing.model].filter(Boolean).join(' ')}
                  {listing.mileage && (
                    <span className="ml-4">
                      <strong>Mileage:</strong> {listing.mileage.toLocaleString()} miles
                    </span>
                  )}
                </div>
              )}

              {/* Metadata */}
              <div className="flex items-center space-x-4 text-gray-400 text-sm">
                {listing.location && (
                  <div className="flex items-center space-x-1">
                    <MapPin className="w-4 h-4" />
                    <span>{listing.location}</span>
                  </div>
                )}
                <div className="flex items-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDistanceToNow(new Date(listing.created_at), { addSuffix: true })}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Eye className="w-4 h-4" />
                  <span>{listing.views_count} views</span>
                </div>
              </div>
            </div>

            {/* Seller Info */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Seller Information</h3>
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  {listing.profile_image_url ? (
                    <img 
                      src={listing.profile_image_url} 
                      alt={listing.username || 'Seller'} 
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                      {(listing.username || 'S').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-1">
                    <h4 className="font-semibold text-white">{listing.username || 'Anonymous Seller'}</h4>
                    <ReputationTooltip score={listing.reputation_score || 0} userId={listing.user_id}>
                      <ReputationBadge 
                        score={listing.reputation_score || 0} 
                        size="sm"
                        interactive={true}
                      />
                    </ReputationTooltip>
                  </div>
                  <div className="flex items-center space-x-4 text-gray-400 text-sm">
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4" />
                      <span>{listing.user_successful_transactions || 0} successful transactions</span>
                    </div>
                    <button 
                      className="text-purple-400 hover:text-purple-300 transition-colors flex items-center space-x-1"
                      onClick={() => navigate(`/profile/${listing.user_id}`)}
                    >
                      <span>View Profile</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-3">Description</h3>
              <div className="text-gray-300 whitespace-pre-wrap bg-gray-800 rounded-xl border border-gray-700 p-4">
                {listing.description}
              </div>
            </div>

            {/* Hashtags */}
            {hashtags.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {hashtags.map((tag: string, index: number) => (
                    <span
                      key={index}
                      className="bg-purple-600/20 text-purple-300 px-3 py-1 rounded-full text-sm"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {!isOwnListing && listing.is_sold === 0 && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleMakeOffer}
                    className="flex items-center justify-center space-x-2 bg-gray-700 text-white py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors"
                  >
                    <DollarSign className="w-5 h-5" />
                    <span>Make Offer</span>
                  </button>
                  <button
                    onClick={handleMessageSeller}
                    className="flex items-center justify-center space-x-2 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Message Seller</span>
                  </button>
                </div>
                <button
                  onClick={handleBuyNow}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-lg font-bold text-lg hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center space-x-2"
                >
                  <ShoppingCart className="w-6 h-6" />
                  <span>Buy Now - {price}</span>
                </button>
              </div>
            )}

            {listing.is_sold === 1 && (
              <div className="bg-red-600/10 border border-red-600/30 rounded-xl p-4 text-center">
                <p className="text-red-400 font-semibold">This item has been sold</p>
              </div>
            )}

            {isOwnListing && (
              <div className="bg-blue-600/10 border border-blue-600/30 rounded-xl p-4 text-center">
                <p className="text-blue-400 font-semibold">This is your listing</p>
              </div>
            )}
          </div>
        </div>

        {/* Report Modal */}
        <ReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          contentType="listing"
          contentId={listing?.id || 0}
          contentPreview={listing ? `${listing.title} - ${(listing.description || '').substring(0, 100)}...` : ''}
        />
      </div>
    </Layout>
  );
}
