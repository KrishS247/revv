import { Calendar, MapPin, Users, Clock, MessageSquare, Shield, Share2 } from 'lucide-react';
import { Event } from '@/shared/types';
import { format, formatDistanceToNow } from 'date-fns';
import { useState, useEffect } from 'react';
import { apiPost, useApi } from '@/react-app/hooks/useApi';
import RSVPModal from '@/react-app/components/RSVPModal';
import ShareModal from '@/react-app/components/ShareModal';

interface EventCardProps {
  event: Event;
  currentUser?: any;
  onLoginPrompt: () => void;
  onRefresh: () => void;
}

export default function EventCard({ event, currentUser, onLoginPrompt, onRefresh }: EventCardProps) {
  const [isRsvping, setIsRsvping] = useState(false);
  const [hasRsvped, setHasRsvped] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<string | null>(null);
  const [showMessaging, setShowMessaging] = useState(false);
  const [showRSVPModal, setShowRSVPModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  const eventDate = new Date(event.date_time);
  const isUpcoming = eventDate > new Date();
  const isOrganizer = currentUser && event.user_id === currentUser.id;

  // Check user's RSVP status
  const { data: rsvpData } = useApi<{status: string | null, hasRsvped: boolean}>(
    currentUser ? `/api/events/${event.id}/rsvp` : '',
    [currentUser?.id, event.id]
  );

  useEffect(() => {
    if (rsvpData) {
      setHasRsvped(rsvpData.hasRsvped);
      setRsvpStatus(rsvpData.status);
    }
  }, [rsvpData]);

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'car_show': return 'from-blue-500 to-blue-600';
      case 'track_day': return 'from-red-500 to-red-600';
      case 'meet_up': return 'from-green-500 to-green-600';
      case 'race': return 'from-yellow-500 to-yellow-600';
      case 'workshop': return 'from-purple-500 to-purple-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getEventTypeLabel = (type: string) => {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const getEventTypeIcon = (type: string) => {
    switch (type) {
      case 'car_show': return '🏆';
      case 'track_day': return '🏁';
      case 'meet_up': return '🤝';
      case 'race': return '🏎️';
      case 'workshop': return '🔧';
      default: return '📅';
    }
  };

  const handleRSVP = async () => {
    if (!currentUser) {
      onLoginPrompt();
      return;
    }

    // Check if user is verified (placeholder for now)
    const isVerified = true; // This would check currentUser.is_verified from profile
    if (!isVerified) {
      setShowVerificationModal(true);
      return;
    }

    // Show confirmation modal
    if (rsvpStatus !== 'attending') {
      setShowRSVPModal(true);
    } else {
      // Direct cancel RSVP
      await cancelRSVP();
    }
  };

  const confirmRSVP = async () => {
    if (isRsvping) return;
    setIsRsvping(true);

    try {
      await apiPost(`/api/events/${event.id}/rsvp`, { status: 'attending' });
      setHasRsvped(true);
      setRsvpStatus('attending');
      setShowRSVPModal(false);
      onRefresh();
      
      // Show success message
      setTimeout(() => {
        alert('🚗🔥 You\'re going! See you at the event!');
      }, 100);
    } catch (error) {
      console.error('Failed to RSVP:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to RSVP. Please try again.';
      alert(errorMessage);
    } finally {
      setIsRsvping(false);
    }
  };

  const cancelRSVP = async () => {
    if (isRsvping) return;
    setIsRsvping(true);

    try {
      await apiPost(`/api/events/${event.id}/rsvp`, { status: 'not_going' });
      setHasRsvped(false);
      setRsvpStatus('not_going');
      onRefresh();
    } catch (error) {
      console.error('Failed to cancel RSVP:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to cancel RSVP. Please try again.';
      alert(errorMessage);
    } finally {
      setIsRsvping(false);
    }
  };

  const handleMessageAttendees = () => {
    if (!currentUser || !isOrganizer) return;
    // For now, show the placeholder modal
    // In the future, this could open a group messaging interface
    setShowMessaging(true);
  };

  const attendancePercentage = event.max_attendees 
    ? Math.min((event.current_attendees / event.max_attendees) * 100, 100)
    : 0;

  const isFull = !!(event.max_attendees && event.current_attendees && event.current_attendees >= event.max_attendees);

  return (
    <div className={`bg-gray-800 rounded-xl border overflow-hidden transition-all hover:scale-105 ${
      isUpcoming ? 'border-gray-700 hover:border-purple-500/30' : 'border-gray-600 opacity-75'
    }`}>
      {/* Cover Image */}
      <div className="relative aspect-[16/9] bg-gray-700">
        {event.cover_image_url ? (
          <img
            src={event.cover_image_url}
            alt={event.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500 bg-gradient-to-br from-gray-700 to-gray-800">
            <div className="text-center">
              <div className="text-4xl mb-2">{getEventTypeIcon(event.event_type)}</div>
              <Calendar className="w-16 h-16 mx-auto" />
            </div>
          </div>
        )}
        
        {/* Event Type Badge */}
        <div className={`absolute top-3 left-3 bg-gradient-to-r ${getEventTypeColor(event.event_type)} px-3 py-1 rounded-full text-white text-sm font-medium flex items-center space-x-1`}>
          <span>{getEventTypeIcon(event.event_type)}</span>
          <span>{getEventTypeLabel(event.event_type)}</span>
        </div>

        {/* Featured Badge */}
        {event.is_featured === 1 && (
          <div className="absolute top-3 right-3 bg-gradient-to-r from-yellow-500 to-orange-500 px-3 py-1 rounded-full text-white text-sm font-bold">
            ⭐ Featured
          </div>
        )}

        {/* Full Event Badge */}
        {isFull && isUpcoming && (
          <div className="absolute top-12 right-3 bg-red-500 px-3 py-1 rounded-full text-white text-xs font-bold">
            FULL
          </div>
        )}

        {/* Date Overlay */}
        <div className="absolute bottom-3 left-3 bg-black/80 backdrop-blur-sm px-3 py-2 rounded-lg text-white">
          <div className="text-xs text-gray-300">
            {format(eventDate, 'MMM')}
          </div>
          <div className="text-xl font-bold">
            {format(eventDate, 'd')}
          </div>
        </div>

        {/* Attendee Count Overlay */}
        <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-sm px-3 py-2 rounded-lg text-white">
          <div className="flex items-center space-x-1">
            <Users className="w-4 h-4" />
            <span className="text-sm font-semibold">{event.current_attendees}</span>
            {event.max_attendees && (
              <span className="text-xs text-gray-300">/ {event.max_attendees}</span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-white text-xl mb-2 leading-tight">
          {event.title}
        </h3>

        <p className="text-gray-400 text-sm line-clamp-3 mb-4">
          {event.description}
        </p>

        {/* Event Details */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center space-x-2 text-gray-300 text-sm">
            <Clock className="w-4 h-4 text-purple-400" />
            <span>
              {format(eventDate, 'EEEE, MMMM d, yyyy')} at {format(eventDate, 'h:mm a')}
            </span>
          </div>
          
          <div className="flex items-center space-x-2 text-gray-300 text-sm">
            <MapPin className="w-4 h-4 text-purple-400" />
            <span>{event.location}</span>
          </div>

          {/* RSVP Progress Bar */}
          {event.max_attendees && (
            <div className="flex items-center space-x-2 text-gray-300 text-sm">
              <Users className="w-4 h-4 text-purple-400" />
              <span>
                {event.current_attendees} / {event.max_attendees} attendees
              </span>
              <div className="flex-1 bg-gray-700 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${
                    isFull 
                      ? 'bg-gradient-to-r from-red-500 to-red-600'
                      : 'bg-gradient-to-r from-purple-500 to-pink-500'
                  }`}
                  style={{ width: `${attendancePercentage}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Organizer Info */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-700 mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              {event.profile_image_url ? (
                <img 
                  src={event.profile_image_url} 
                  alt={event.username || 'Organizer'} 
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-white text-xs font-semibold leading-none flex items-center justify-center w-full h-full">
                  {(event.username || 'O').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-1">
              <span className="text-gray-300 text-sm">
                Organized by {event.username || 'Anonymous'}
              </span>
              {/* Verified organizer badge */}
              <Shield className="w-3 h-3 text-green-400" />
            </div>
          </div>

          <div className="text-gray-500 text-xs">
            {isUpcoming 
              ? `In ${formatDistanceToNow(eventDate)}`
              : formatDistanceToNow(eventDate, { addSuffix: true })
            }
          </div>
        </div>

        {/* Action Buttons */}
        {isUpcoming && (
          <div className="flex items-center space-x-2">
            {!isOrganizer ? (
              <button 
                onClick={handleRSVP}
                disabled={isRsvping || (isFull && !hasRsvped)}
                className={`flex-1 py-2 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                  rsvpStatus === 'attending'
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : isFull && !hasRsvped
                      ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
                }`}
              >
                {isRsvping 
                  ? 'Processing...' 
                  : rsvpStatus === 'attending'
                    ? '✓ Going' 
                    : isFull && !hasRsvped
                      ? 'Event Full' 
                      : 'RSVP'
                }
              </button>
            ) : (
              <button
                onClick={handleMessageAttendees}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-all flex items-center justify-center space-x-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message Attendees</span>
              </button>
            )}
            
            {/* Share button for all users */}
            <button 
              onClick={() => setShowShareModal(true)}
              className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center space-x-1"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        )}

        {/* Past Event Badge */}
        {!isUpcoming && (
          <div className="w-full py-2 bg-gray-700 text-gray-400 rounded-lg text-center font-medium">
            Event Completed
          </div>
        )}

        {/* Login Prompt for Unauthenticated Users */}
        {!currentUser && isUpcoming && (
          <button
            onClick={onLoginPrompt}
            className="w-full mt-2 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
          >
            Log In to RSVP
          </button>
        )}

        {/* Verification Required Notice */}
        {currentUser && false && isUpcoming && !isOrganizer && (
          <div className="mt-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <div className="flex items-center space-x-2 text-yellow-400 text-sm">
              <Shield className="w-4 h-4" />
              <span>Verification required to RSVP to events</span>
            </div>
          </div>
        )}
      </div>

      {/* RSVP Confirmation Modal */}
      <RSVPModal
        isOpen={showRSVPModal}
        onClose={() => setShowRSVPModal(false)}
        event={event}
        onConfirm={confirmRSVP}
        isSubmitting={isRsvping}
      />

      {/* Share Modal */}
      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title={event.title}
        description={event.description}
        url={`${window.location.origin}/events/${event.id}`}
      />

      {/* Verification Required Modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 w-full max-w-md">
            <div className="text-center">
              <Shield className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Verification Required</h3>
              <p className="text-gray-300 mb-6">
                Only verified users can RSVP to events. Please complete ID verification to continue.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowVerificationModal(false)}
                  className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Later
                </button>
                <button
                  onClick={() => {
                    setShowVerificationModal(false);
                    // Navigate to verification page (to be implemented)
                    alert('Verification system will be implemented soon!');
                  }}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  Verify Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Messaging Modal (placeholder) */}
      {showMessaging && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">Message Attendees</h3>
            <p className="text-gray-400 mb-4">
              Send a message to all {event.current_attendees} attendees of "{event.title}"
            </p>
            <textarea
              placeholder="Enter your message..."
              className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              rows={4}
            />
            <div className="flex space-x-3 mt-4">
              <button
                onClick={() => setShowMessaging(false)}
                className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all">
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
