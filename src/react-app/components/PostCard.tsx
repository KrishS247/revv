import { useState } from 'react';
import { Heart, MessageCircle, Share, Play, Flag, Copy, X } from 'lucide-react';
import { Post, PostComment } from '@/shared/types';
import { formatDistanceToNow } from 'date-fns';
import { apiPost } from '@/react-app/hooks/useApi';
import ReputationBadge from './ReputationBadge';
import ReportModal from './ReportModal';

interface PostCardProps {
  post: Post;
  currentUser?: any;
  onHashtagClick: (hashtag: string) => void;
  onLoginPrompt: () => void;
  onRefresh: () => void;
}

export default function PostCard({ 
  post, 
  currentUser, 
  onHashtagClick, 
  onLoginPrompt,
  onRefresh 
}: PostCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const imageUrls = post.image_urls ? JSON.parse(post.image_urls) : [];
  const carTags = post.car_tags ? JSON.parse(post.car_tags) : [];

  // Parse hashtags from content
  const parseContentWithHashtags = (content: string) => {
    const hashtagRegex = /#(\w+)/g;
    const parts = content.split(hashtagRegex);
    
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        // This is a hashtag (captured group)
        return (
          <button
            key={index}
            onClick={() => onHashtagClick(part)}
            className="text-purple-400 hover:text-purple-300 font-medium transition-colors"
          >
            #{part}
          </button>
        );
      }
      return part;
    });
  };

  const handleLike = async () => {
    if (!currentUser) {
      onLoginPrompt();
      return;
    }

    if (isLiking) return;
    setIsLiking(true);

    try {
      if (isLiked) {
        await apiPost(`/api/posts/${post.id}/unlike`, {});
        setIsLiked(false);
        setLikesCount(prev => Math.max(0, prev - 1));
      } else {
        await apiPost(`/api/posts/${post.id}/like`, {});
        setIsLiked(true);
        setLikesCount(prev => prev + 1);
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleComment = async () => {
    if (!currentUser) {
      onLoginPrompt();
      return;
    }
    
    if (showComments) {
      setShowComments(false);
      return;
    }

    setShowComments(true);
    setLoadingComments(true);
    
    try {
      const response = await fetch(`/api/posts/${post.id}/comments`);
      if (response.ok) {
        const commentsData = await response.json();
        setComments(commentsData);
      }
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newComment.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      await apiPost(`/api/posts/${post.id}/comment`, {
        content: newComment.trim()
      });
      
      // Add the new comment to local state
      const newCommentObj: PostComment = {
        id: Date.now(), // Temporary ID
        post_id: post.id,
        user_id: currentUser.id,
        content: newComment.trim(),
        username: currentUser.google_user_data?.name || currentUser.email.split('@')[0],
        profile_image_url: currentUser.google_user_data?.picture || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      setComments(prev => [...prev, newCommentObj]);
      setNewComment('');
      onRefresh(); // Refresh to get updated comment count
    } catch (error) {
      console.error('Failed to post comment:', error);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleShare = () => {
    setShowShareModal(true);
  };

  const shareToNative = () => {
    if ('share' in navigator) {
      navigator.share({
        title: `${post.username || 'User'}'s post on Revv`,
        text: post.content,
        url: window.location.href
      });
    }
    setShowShareModal(false);
  };

  const copyToClipboard = () => {
    const shareText = `Check out this post on Revv: "${post.content}" - ${window.location.href}`;
    navigator.clipboard.writeText(shareText).then(() => {
      // Could add a toast notification here
      console.log('Copied to clipboard');
    });
    setShowShareModal(false);
  };

  const shareToTwitter = () => {
    const tweetText = `Check out this post on Revv: "${post.content}"`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(window.location.href)}`;
    window.open(url, '_blank');
    setShowShareModal(false);
  };

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`;
    window.open(url, '_blank');
    setShowShareModal(false);
  };

  // Determine if media is video
  const isVideoUrl = (url: string) => {
    return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
  };

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-purple-500/30 transition-colors">
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
            {post.profile_image_url ? (
              <img 
                src={post.profile_image_url} 
                alt={post.username || 'User'} 
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                {(post.username || 'U').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-white">
                {post.username || 'Anonymous User'}
              </h3>
              <ReputationBadge score={87} size="sm" showLabel={false} />
            </div>
            <p className="text-gray-400 text-sm">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
        </div>
        <div className="relative">
          <button 
            onClick={() => setShowReportModal(true)}
            className="text-gray-400 hover:text-red-400 p-1 transition-colors"
            title="Report post"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Media */}
      {imageUrls.length > 0 && (
        <div className="relative">
          {imageUrls.length === 1 ? (
            // Single media item
            <div className="relative bg-gray-900">
              {isVideoUrl(imageUrls[0]) ? (
                <div className="relative">
                  <video
                    src={imageUrls[0]}
                    controls
                    className="w-full max-h-96 object-contain"
                    poster=""
                  />
                  <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm text-white px-2 py-1 rounded text-xs font-medium">
                    VIDEO
                  </div>
                </div>
              ) : (
                <img
                  src={imageUrls[0]}
                  alt="Post media"
                  className="w-full max-h-96 object-contain"
                />
              )}
            </div>
          ) : (
            // Multiple media items - grid layout
            <div className={`grid gap-1 ${imageUrls.length === 2 ? 'grid-cols-2' : imageUrls.length === 3 ? 'grid-cols-2' : 'grid-cols-2'}`}>
              {imageUrls.slice(0, 4).map((url: string, index: number) => (
                <div 
                  key={index} 
                  className={`relative bg-gray-700 overflow-hidden ${
                    imageUrls.length === 3 && index === 0 ? 'row-span-2' : 'aspect-square'
                  }`}
                >
                  {isVideoUrl(url) ? (
                    <div className="relative w-full h-full">
                      <video
                        src={url}
                        className="w-full h-full object-cover"
                        muted
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Play className="w-8 h-8 text-white" />
                      </div>
                      <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white px-1.5 py-0.5 rounded text-xs">
                        VIDEO
                      </div>
                    </div>
                  ) : (
                    <img
                      src={url}
                      alt={`Post media ${index + 1}`}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                  )}
                  {index === 3 && imageUrls.length > 4 && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <span className="text-white font-semibold text-lg">
                        +{imageUrls.length - 4}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {/* Caption */}
        <div className="text-gray-200 leading-relaxed mb-3">
          <span className="font-semibold text-white mr-2">{post.username || 'Anonymous User'}</span>
          {parseContentWithHashtags(post.content)}
        </div>
        
        {/* Car Tags as hashtags */}
        {carTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {carTags.map((tag: string, index: number) => (
              <button
                key={index}
                onClick={() => onHashtagClick(tag)}
                className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-4">
            <button 
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center space-x-2 transition-colors ${
                isLiked 
                  ? 'text-red-500' 
                  : currentUser 
                    ? 'text-gray-400 hover:text-red-400' 
                    : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <Heart className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} />
            </button>
            <button 
              onClick={handleComment}
              className={`flex items-center space-x-2 transition-colors ${
                currentUser 
                  ? 'text-gray-400 hover:text-blue-400' 
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <MessageCircle className="w-6 h-6" />
            </button>
            <button 
              onClick={handleShare}
              className="flex items-center space-x-2 text-gray-400 hover:text-green-400 transition-colors"
            >
              <Share className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Likes count */}
        {likesCount > 0 && (
          <p className="text-white font-semibold text-sm mb-2">
            {likesCount} {likesCount === 1 ? 'like' : 'likes'}
          </p>
        )}

        {/* Comments count */}
        {post.comments_count > 0 && (
          <button 
            onClick={handleComment}
            className="text-gray-400 hover:text-gray-300 text-sm mb-3 block"
          >
            View all {post.comments_count} comments
          </button>
        )}

        {/* Comment input for logged-in users */}
        {currentUser && showComments && (
          <form onSubmit={handleSubmitComment} className="flex items-center space-x-3 pt-3 border-t border-gray-700">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
              {currentUser.google_user_data.picture ? (
                <img 
                  src={currentUser.google_user_data.picture} 
                  alt="Your avatar" 
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-white text-sm font-semibold leading-none flex items-center justify-center w-full h-full">
                  {currentUser.google_user_data.given_name?.charAt(0) || currentUser.email.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 bg-transparent text-white placeholder-gray-400 text-sm focus:outline-none"
              maxLength={500}
            />
            {newComment.trim() && (
              <button
                type="submit"
                disabled={isSubmittingComment}
                className="text-purple-400 hover:text-purple-300 font-semibold text-sm disabled:opacity-50"
              >
                {isSubmittingComment ? 'Posting...' : 'Post'}
              </button>
            )}
          </form>
        )}

        {/* Comments Display */}
        {showComments && (
          <div className="mt-3 pt-3 border-t border-gray-700">
            {loadingComments ? (
              <div className="text-center py-4">
                <div className="animate-spin w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
              </div>
            ) : comments.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {comments.map((comment) => (
                  <div key={comment.id} className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                      {comment.profile_image_url ? (
                        <img 
                          src={comment.profile_image_url} 
                          alt={comment.username || 'User'} 
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-xs font-semibold leading-none flex items-center justify-center w-full h-full">
                          {(comment.username || 'U').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="bg-gray-700 rounded-lg px-3 py-2">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-semibold text-white text-sm">
                            {comment.username || 'Anonymous User'}
                          </span>
                        </div>
                        <p className="text-gray-200 text-sm">{comment.content}</p>
                      </div>
                      <p className="text-gray-400 text-xs mt-1 ml-1">
                        {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-4">
                No comments yet. Be the first to comment!
              </p>
            )}
          </div>
        )}

        {/* Login prompt for logged-out users */}
        {!currentUser && (
          <div className="pt-3 border-t border-gray-700">
            <button
              onClick={onLoginPrompt}
              className="text-purple-400 hover:text-purple-300 text-sm font-medium"
            >
              Log in to like and comment
            </button>
          </div>
        )}
      </div>

      {/* Report Modal */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        contentType="post"
        contentId={post.id}
        contentPreview={post.content}
      />

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Share Post</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-3">
              {'share' in navigator && (
                <button
                  onClick={shareToNative}
                  className="w-full flex items-center space-x-3 p-3 text-left text-white hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <Share className="w-5 h-5 text-blue-400" />
                  <span>Share via...</span>
                </button>
              )}
              
              <button
                onClick={copyToClipboard}
                className="w-full flex items-center space-x-3 p-3 text-left text-white hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Copy className="w-5 h-5 text-green-400" />
                <span>Copy Link</span>
              </button>
              
              <button
                onClick={shareToTwitter}
                className="w-full flex items-center space-x-3 p-3 text-left text-white hover:bg-gray-700 rounded-lg transition-colors"
              >
                <div className="w-5 h-5 bg-blue-400 rounded flex items-center justify-center">
                  <span className="text-white text-xs font-bold">𝕏</span>
                </div>
                <span>Share on X (Twitter)</span>
              </button>
              
              <button
                onClick={shareToFacebook}
                className="w-full flex items-center space-x-3 p-3 text-left text-white hover:bg-gray-700 rounded-lg transition-colors"
              >
                <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center">
                  <span className="text-white text-xs font-bold">f</span>
                </div>
                <span>Share on Facebook</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
