import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MapPin, Eye, Flag, Shield, Star } from 'lucide-react';
import { MarketplaceListing } from '@/shared/types';
import { formatDistanceToNow } from 'date-fns';
import ReputationBadge from './ReputationBadge';
import ReportModal from './ReportModal';

interface MarketplaceCardProps {
  listing: MarketplaceListing;
}

export default function MarketplaceCard({ listing }: MarketplaceCardProps) {
  const navigate = useNavigate();
  const [showReportModal, setShowReportModal] = useState(false);
  
  const images = listing.images ? JSON.parse(listing.images) : [];
  const hashtags = listing.hashtags ? JSON.parse(listing.hashtags) : [];
  const price = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: listing.currency,
  }).format(listing.price / 100);

  const isVerifiedSeller = (listing.reputation_score || 0) >= 100;

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'car': return 'from-blue-500 to-blue-600';
      case 'parts': return 'from-green-500 to-green-600';
      case 'accessories': return 'from-purple-500 to-purple-600';
      case 'services': return 'from-orange-500 to-orange-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'excellent': return 'text-green-400';
      case 'good': return 'text-blue-400';
      case 'fair': return 'text-yellow-400';
      case 'poor': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div 
      onClick={() => navigate(`/marketplace/listing/${listing.id}`)}
      className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-purple-500/30 transition-all hover:scale-105 cursor-pointer"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] bg-gray-700">
        {images.length > 0 ? (
          <img
            src={images[0]}
            alt={listing.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            No Image
          </div>
        )}
        
        {/* Category Badge */}
        <div className={`absolute top-3 left-3 bg-gradient-to-r ${getCategoryColor(listing.category)} px-3 py-1 rounded-full text-white text-sm font-medium`}>
          {listing.category.charAt(0).toUpperCase() + listing.category.slice(1)}
        </div>

        {/* Verified Seller Badge */}
        {isVerifiedSeller && (
          <div className="absolute top-3 right-3 bg-green-500/20 backdrop-blur-sm border border-green-500/50 px-2 py-1 rounded-full flex items-center space-x-1">
            <Shield className="w-3 h-3 text-green-400" />
            <span className="text-green-400 text-xs font-medium">Verified</span>
          </div>
        )}

        {/* Report Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowReportModal(true);
          }}
          className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm p-1.5 rounded-full hover:bg-red-600/80 transition-colors group"
          title="Report listing"
        >
          <Flag className="w-3 h-3 text-white group-hover:text-white" />
        </button>

        {/* Image Count */}
        {images.length > 1 && (
          <div className="absolute bottom-3 right-3 bg-black/60 px-2 py-1 rounded text-white text-sm">
            1/{images.length}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-white text-lg leading-tight flex-1 mr-2">
            {listing.title}
          </h3>
          <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            {price}
          </span>
        </div>

        {/* Car Details */}
        {(listing.make || listing.model || listing.year) && (
          <div className="text-gray-300 text-sm mb-2">
            {[listing.year, listing.make, listing.model].filter(Boolean).join(' ')}
          </div>
        )}

        {/* Description */}
        <p className="text-gray-400 text-sm line-clamp-2 mb-3">
          {listing.description}
        </p>

        {/* Details */}
        <div className="flex flex-wrap gap-2 text-sm mb-3">
          {listing.condition_type && (
            <span className="bg-blue-600/20 text-blue-300 px-2 py-1 rounded text-xs font-medium">
              {listing.condition_type.charAt(0).toUpperCase() + listing.condition_type.slice(1)}
            </span>
          )}
          {listing.condition_rating && (
            <span className={`px-2 py-1 rounded text-xs font-medium ${getConditionColor(listing.condition_rating)}`}>
              {listing.condition_rating.charAt(0).toUpperCase() + listing.condition_rating.slice(1)}
            </span>
          )}
          {listing.subcategory && (
            <span className="bg-purple-600/20 text-purple-300 px-2 py-1 rounded text-xs font-medium">
              {listing.subcategory}
            </span>
          )}
        </div>

        {/* Hashtags */}
        {hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {hashtags.slice(0, 3).map((tag: string, index: number) => (
              <span
                key={index}
                className="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs"
              >
                #{tag}
              </span>
            ))}
            {hashtags.length > 3 && (
              <span className="text-gray-400 text-xs">
                +{hashtags.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-700">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              {listing.profile_image_url ? (
                <img 
                  src={listing.profile_image_url} 
                  alt={listing.username || 'Seller'} 
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-white text-xs font-semibold leading-none flex items-center justify-center w-full h-full">
                  {(listing.username || 'S').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-gray-300 text-sm">
                {listing.username || 'Anonymous'}
              </span>
              <div className="flex items-center space-x-1">
                <ReputationBadge score={listing.reputation_score || 0} size="sm" showLabel={false} />
                {(listing.user_successful_transactions || 0) > 0 && (
                  <div className="flex items-center space-x-1 text-gray-400 text-xs">
                    <Star className="w-3 h-3" />
                    <span>{listing.user_successful_transactions}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-gray-400 text-sm">
            {listing.location && (
              <div className="flex items-center space-x-1">
                <MapPin className="w-4 h-4" />
                <span>{listing.location}</span>
              </div>
            )}
            <div className="flex items-center space-x-1">
              <Eye className="w-4 h-4" />
              <span>{listing.views_count}</span>
            </div>
          </div>
        </div>

        <div className="text-gray-500 text-xs mt-2">
          {formatDistanceToNow(new Date(listing.created_at), { addSuffix: true })}
        </div>
      </div>

      {/* Report Modal */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        contentType="listing"
        contentId={listing.id}
        contentPreview={`${listing.title} - ${listing.description}`}
      />
    </div>
  );
}
