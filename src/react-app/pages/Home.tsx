import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { 
  Car, 
  Users, 
  ShoppingBag, 
  Calendar, 
  Sparkles, 
  Shield, 
  Zap,
  ArrowRight 
} from 'lucide-react';
import AuthModal from '@/react-app/components/AuthModal';

export default function Home() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/feed');
    }
  }, [user, navigate]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin">
          <Car className="w-10 h-10 text-purple-500" />
        </div>
      </div>
    );
  }

  const features = [
    {
      icon: Users,
      title: 'Social Network',
      description: 'Connect with fellow car enthusiasts, share your rides, and discover amazing builds'
    },
    {
      icon: ShoppingBag,
      title: 'Verified Marketplace',
      description: 'Buy and sell cars, parts, and accessories with confidence in our trusted marketplace'
    },
    {
      icon: Calendar,
      title: 'Event Hub',
      description: 'Find car shows, track days, meets, and races happening near you'
    }
  ];

  const benefits = [
    {
      icon: Shield,
      title: 'Verified Listings',
      description: 'All marketplace items go through our verification process'
    },
    {
      icon: Zap,
      title: 'Real-time Updates',
      description: 'Stay up to date with the latest posts and events'
    },
    {
      icon: Sparkles,
      title: 'Premium Experience',
      description: 'Sleek, modern interface designed for car enthusiasts'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-gray-900 to-pink-600/20" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            {/* Logo */}
            <div className="flex items-center justify-center mb-8">
              <img 
                src="https://mocha-cdn.com/019921fc-c216-72b1-a9f9-726a7d517ec9/REVV-6.png" 
                alt="REVV"
                className="h-20 w-auto"
              />
            </div>

            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              <span className="block bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Redline Your Passion
              </span>
            </h2>

            <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
              Shift into connection, gear up to buy and sell, and redline your way to the best events — all in the most trusted car community.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg hover:shadow-purple-500/25"
              >
                <span>Rip It</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                className="border border-gray-600 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-800 transition-colors"
              >
                Learn More
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <section id="features" className="py-24 bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Everything You Need in One Platform
            </h3>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Revv combines social networking, marketplace, and events into one seamless experience
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="bg-gray-900 rounded-xl p-8 border border-gray-700 hover:border-purple-500/50 transition-colors group"
                >
                  <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-lg w-fit mb-6 group-hover:scale-110 transition-transform">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <h4 className="text-2xl font-bold text-white mb-4">{feature.title}</h4>
                  <p className="text-gray-300 leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24 bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Why Choose Revv?
            </h3>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Built by enthusiasts, for enthusiasts. We understand what matters to the car community.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={index}
                  className="text-center group"
                >
                  <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 p-6 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Icon className="w-10 h-10 text-purple-400" />
                  </div>
                  <h4 className="text-xl font-bold text-white mb-3">{benefit.title}</h4>
                  <p className="text-gray-300">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-purple-600/10 to-pink-600/10 border-t border-gray-700">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h3 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Join the Community?
          </h3>
          <p className="text-xl text-gray-300 mb-8">
            Start connecting with car enthusiasts, discover amazing deals, and never miss an event again.
          </p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg hover:shadow-purple-500/25 mx-auto"
          >
            <span>Rip It</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
      />
    </div>
  );
}
