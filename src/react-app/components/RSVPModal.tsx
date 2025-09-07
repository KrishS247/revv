import { X, Calendar, MapPin, Users, Shield } from 'lucide-react';
import { Event } from '@/shared/types';
import { format } from 'date-fns';

interface RSVPModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: Event;
  onConfirm: () => void;
  isSubmitting: boolean;
}

export default function RSVPModal({ isOpen, onClose, event, onConfirm, isSubmitting }: RSVPModalProps) {
  if (!isOpen) return null;

  const eventDate = new Date(event.date_time);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">Confirm RSVP</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Event Info */}
        <div className="bg-gray-700/50 rounded-lg p-4 mb-6">
          <h4 className="text-white font-semibold mb-3">{event.title}</h4>
          
          <div className="space-y-2 text-sm text-gray-300">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-purple-400" />
              <span>
                {format(eventDate, 'EEEE, MMMM d, yyyy')} at {format(eventDate, 'h:mm a')}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-purple-400" />
              <span>{event.location}</span>
            </div>

            {event.max_attendees && (
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-purple-400" />
                <span>
                  {event.current_attendees} / {event.max_attendees} attendees
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Verification Notice */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <Shield className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="text-blue-300 font-medium mb-1">Verified Users Only</p>
              <p className="text-blue-200">
                Only verified community members can RSVP to events to ensure safety and trust.
              </p>
            </div>
          </div>
        </div>

        {/* Confirmation */}
        <div className="text-center mb-6">
          <p className="text-gray-300 mb-2">
            Are you sure you want to RSVP to this event?
          </p>
          <p className="text-gray-400 text-sm">
            You'll be added to the attendees list and can receive event updates.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 bg-gray-700 text-white py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Confirming...' : 'Confirm RSVP'}
          </button>
        </div>
      </div>
    </div>
  );
}
