import { useAuth } from '@getmocha/users-service/react';

import { useEffect, useState } from 'react';
import { Plus, Filter, Search, Calendar, MapPin, Shield } from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import EventCard from '@/react-app/components/EventCard';
import { useApi } from '@/react-app/hooks/useApi';
import { Event } from '@/shared/types';
import AuthModal from '@/react-app/components/AuthModal';
import CreateEventModal from '@/react-app/components/CreateEventModal';

export default function Events() {
  const { user, isPending } = useAuth();
  const [selectedType, setSelectedType] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [nearbyOnly, setNearbyOnly] = useState(false);

  const { data: events, loading, error, refetch } = useApi<Event[]>('/api/events');

  useEffect(() => {
    // Request user location for nearby filtering
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Location access denied:', error);
        }
      );
    }
  }, []);

  // For public browsing - don't redirect unauthenticated users
  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  const eventTypes = [
    { value: '', label: 'All Events' },
    { value: 'car_show', label: 'Car Shows', icon: '🏆' },
    { value: 'track_day', label: 'Track Days', icon: '🏁' },
    { value: 'meet_up', label: 'Meet Ups', icon: '🤝' },
    { value: 'race', label: 'Races', icon: '🏎️' },
    { value: 'workshop', label: 'Workshops', icon: '🔧' },
  ];

  const dateFilters = [
    { value: '', label: 'All Dates' },
    { value: 'today', label: 'Today' },
    { value: 'tomorrow', label: 'Tomorrow' },
    { value: 'this_week', label: 'This Week' },
    { value: 'this_weekend', label: 'This Weekend' },
    { value: 'next_week', label: 'Next Week' },
    { value: 'this_month', label: 'This Month' },
  ];

  const handleCreateEvent = () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    // Check if user is verified (placeholder - would need to check from profile)
    // if (!user.is_verified) {
    //   alert('Only verified users can create events. Please complete your verification first.');
    //   return;
    // }

    setShowCreateModal(true);
  };

  // Filter events based on search and filters
  const filteredEvents = events?.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = !selectedType || event.event_type === selectedType;
    
    // Date filtering logic
    let matchesDate = true;
    if (selectedDate) {
      const eventDate = new Date(event.date_time);
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      switch (selectedDate) {
        case 'today':
          matchesDate = eventDate.toDateString() === today.toDateString();
          break;
        case 'tomorrow':
          matchesDate = eventDate.toDateString() === tomorrow.toDateString();
          break;
        case 'this_week':
          const endOfWeek = new Date(today);
          endOfWeek.setDate(today.getDate() + (7 - today.getDay()));
          matchesDate = eventDate >= today && eventDate <= endOfWeek;
          break;
        case 'this_weekend':
          const saturday = new Date(today);
          saturday.setDate(today.getDate() + (6 - today.getDay()));
          const sunday = new Date(saturday);
          sunday.setDate(saturday.getDate() + 1);
          matchesDate = eventDate.toDateString() === saturday.toDateString() || 
                       eventDate.toDateString() === sunday.toDateString();
          break;
        case 'next_week':
          const nextWeekStart = new Date(today);
          nextWeekStart.setDate(today.getDate() + (7 - today.getDay()));
          const nextWeekEnd = new Date(nextWeekStart);
          nextWeekEnd.setDate(nextWeekStart.getDate() + 7);
          matchesDate = eventDate >= nextWeekStart && eventDate <= nextWeekEnd;
          break;
        case 'this_month':
          matchesDate = eventDate.getMonth() === today.getMonth() && 
                       eventDate.getFullYear() === today.getFullYear();
          break;
      }
    }
    
    return matchesSearch && matchesType && matchesDate;
  }) || [];

  const featuredEvents = filteredEvents.filter(event => event.is_featured === 1);
  const regularEvents = filteredEvents.filter(event => event.is_featured !== 1);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Events</h1>
            <p className="text-gray-400">
              Discover car shows, track days, meets, and more happening near you
            </p>
            {!user && (
              <p className="text-purple-400 text-sm mt-1">
                📋 Browse events freely, log in to RSVP and create events
              </p>
            )}
          </div>
          <button 
            onClick={handleCreateEvent}
            className="mt-4 md:mt-0 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>{user ? 'Create Event' : 'Log In to Create'}</span>
          </button>
        </div>

        {/* Filters */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search events..."
                className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Event Type Filter */}
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                {eventTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.icon ? `${type.icon} ${type.label}` : type.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Filter */}
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-gray-400" />
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                {dateFilters.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Location Filter */}
            {userLocation && (
              <div className="flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-gray-400" />
                <label className="flex items-center space-x-2 text-white text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nearbyOnly}
                    onChange={(e) => setNearbyOnly(e.target.checked)}
                    className="rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800"
                  />
                  <span>Nearby only</span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Verification Notice for Unverified Users - placeholder */}
        {user && false && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6">
            <div className="flex items-center space-x-3">
              <Shield className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-yellow-400 font-semibold">Verification Required</h3>
                <p className="text-yellow-300 text-sm">
                  Complete your identity verification to create events and RSVP to events.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Events Display */}
        {loading ? (
          <div className="space-y-8">
            {/* Featured Events Skeleton */}
            <div>
              <div className="h-6 bg-gray-700 rounded w-32 mb-4"></div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden animate-pulse">
                    <div className="aspect-[16/9] bg-gray-700"></div>
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-gray-700 rounded"></div>
                      <div className="h-4 bg-gray-700 rounded w-2/3"></div>
                      <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-400 mb-4">Failed to load events</p>
            <button 
              onClick={refetch}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="space-y-8">
            {/* Featured Events */}
            {featuredEvents.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
                  <span>⭐</span>
                  <span>Featured Events</span>
                </h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredEvents.map((event) => (
                    <EventCard 
                      key={event.id} 
                      event={event} 
                      currentUser={user}
                      onLoginPrompt={() => setShowAuthModal(true)}
                      onRefresh={refetch}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Regular Events */}
            {regularEvents.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
                  <Calendar className="w-6 h-6" />
                  <span>Upcoming Events</span>
                </h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {regularEvents.map((event) => (
                    <EventCard 
                      key={event.id} 
                      event={event} 
                      currentUser={user}
                      onLoginPrompt={() => setShowAuthModal(true)}
                      onRefresh={refetch}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-8">
              <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">
                {searchTerm || selectedType || selectedDate ? 'No events found' : 'No events yet!'}
              </h3>
              <p className="text-gray-400 mb-4">
                {searchTerm || selectedType || selectedDate 
                  ? 'Try adjusting your search or filters'
                  : 'Be the first to organize an event for the community.'
                }
              </p>
              {!searchTerm && !selectedType && !selectedDate && (
                <button
                  onClick={handleCreateEvent}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-2 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  {user ? 'Create First Event' : 'Log In to Create Event'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Create Event Modal */}
        <CreateEventModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            refetch();
            setShowCreateModal(false);
          }}
        />

        {/* Auth Modal */}
        <AuthModal 
          isOpen={showAuthModal} 
          onClose={() => setShowAuthModal(false)} 
        />
      </div>
    </Layout>
  );
}
