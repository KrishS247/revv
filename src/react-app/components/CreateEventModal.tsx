import { useState } from 'react';
import { X, Calendar, MapPin, Users, Upload, Clock } from 'lucide-react';
import { CreateEventRequest } from '@/shared/types';
import { apiPost } from '@/react-app/hooks/useApi';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateEventModal({ isOpen, onClose, onSuccess }: CreateEventModalProps) {
  const [formData, setFormData] = useState<Partial<CreateEventRequest>>({
    title: '',
    description: '',
    event_type: 'meet_up',
    date_time: '',
    location: '',
    max_attendees: undefined,
    cover_image_url: '',
  });

  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const eventTypes = [
    { value: 'car_show', label: 'Car Show', icon: '🏆', description: 'Display and competition event' },
    { value: 'track_day', label: 'Track Day', icon: '🏁', description: 'Racing and performance driving' },
    { value: 'meet_up', label: 'Meet Up', icon: '🤝', description: 'Casual gathering and socializing' },
    { value: 'race', label: 'Race', icon: '🏎️', description: 'Competitive racing event' },
    { value: 'workshop', label: 'Workshop', icon: '🔧', description: 'Educational and hands-on learning' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!formData.title?.trim() || !dateInput || !timeInput || !formData.location?.trim()) {
      alert('Please fill in all required fields (Title, Date, Time, Location)');
      return;
    }

    // Validate date is in the future
    const eventDateTime = new Date(`${dateInput}T${timeInput}`);
    if (eventDateTime <= new Date()) {
      alert('Event date must be in the future');
      return;
    }

    setIsSubmitting(true);
    try {
      const eventData: CreateEventRequest = {
        title: formData.title.trim(),
        description: formData.description?.trim() || 'Event details to be announced.',
        event_type: formData.event_type as any,
        date_time: `${dateInput}T${timeInput}:00`,
        location: formData.location.trim(),
        max_attendees: formData.max_attendees && formData.max_attendees > 0 ? formData.max_attendees : undefined,
        cover_image_url: formData.cover_image_url?.trim() || undefined,
      };

      await apiPost('/api/events', eventData);
      onSuccess();
      onClose();
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        event_type: 'meet_up',
        date_time: '',
        location: '',
        max_attendees: undefined,
        cover_image_url: '',
      });
      setDateInput('');
      setTimeInput('');
    } catch (error) {
      console.error('Failed to create event:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create event. Please try again.';
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const selectedEventType = eventTypes.find(type => type.value === formData.event_type);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 rounded-xl border border-gray-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Create New Event</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Event Title */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Event Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="e.g., JDM Cars & Coffee Meet"
                maxLength={100}
              />
            </div>

            {/* Event Type */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Event Type *
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {eventTypes.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, event_type: type.value as any })}
                    className={`p-4 rounded-lg border text-left transition-all ${
                      formData.event_type === type.value
                        ? 'border-purple-500 bg-purple-500/10 text-white'
                        : 'border-gray-600 bg-gray-700/50 text-gray-300 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="text-2xl">{type.icon}</span>
                      <span className="font-semibold">{type.label}</span>
                    </div>
                    <p className="text-sm text-gray-400">{type.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Description (Optional)
              </label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                placeholder="Describe your event, what to expect, any requirements... (optional)"
                maxLength={1000}
              />
              <div className="text-right text-gray-400 text-xs mt-1">
                {formData.description?.length || 0}/1000
              </div>
            </div>

            {/* Date and Time */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <Clock className="w-4 h-4 inline mr-2" />
                  Time *
                </label>
                <input
                  type="time"
                  required
                  value={timeInput}
                  onChange={(e) => setTimeInput(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <MapPin className="w-4 h-4 inline mr-2" />
                Location *
              </label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="e.g., Sunset Boulevard Parking Lot, Los Angeles"
              />
            </div>

            {/* Max Attendees */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <Users className="w-4 h-4 inline mr-2" />
                Max Attendees (Optional)
              </label>
              <input
                type="number"
                min="1"
                max="10000"
                value={formData.max_attendees || ''}
                onChange={(e) => setFormData({ ...formData, max_attendees: parseInt(e.target.value) || undefined })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Leave empty for no limit"
              />
              <p className="text-gray-400 text-xs mt-1">
                Set a limit to control event size and create exclusivity
              </p>
            </div>

            {/* Cover Image */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <Upload className="w-4 h-4 inline mr-2" />
                Cover Image URL (Optional)
              </label>
              <input
                type="url"
                value={formData.cover_image_url}
                onChange={(e) => setFormData({ ...formData, cover_image_url: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="https://example.com/image.jpg"
              />
              <p className="text-gray-400 text-xs mt-1">
                Add a cover image to make your event more appealing
              </p>
            </div>

            {/* Preview */}
            {formData.title && formData.event_type && (
              <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
                <h4 className="text-white font-semibold mb-2">Preview</h4>
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-2xl">{selectedEventType?.icon}</span>
                  <div>
                    <div className="text-white font-medium">{formData.title}</div>
                    <div className="text-purple-400 text-sm">{selectedEventType?.label}</div>
                  </div>
                </div>
                {dateInput && timeInput && (
                  <div className="text-gray-300 text-sm">
                    📅 {new Date(`${dateInput}T${timeInput}`).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit'
                    })}
                  </div>
                )}
                {formData.location && (
                  <div className="text-gray-300 text-sm">📍 {formData.location}</div>
                )}
              </div>
            )}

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
                disabled={isSubmitting || !formData.title || !dateInput || !timeInput || !formData.location}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Creating...' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
