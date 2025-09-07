import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useEffect } from 'react';
import { Car } from 'lucide-react';

export default function AuthCallback() {
  const { exchangeCodeForSessionToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        await exchangeCodeForSessionToken();
        // Check if user needs onboarding
        const response = await fetch('/api/users/onboarding-status');
        const { needsOnboarding } = await response.json();
        
        if (needsOnboarding) {
          navigate('/onboarding');
        } else {
          navigate('/feed');
        }
      } catch (error) {
        console.error('Authentication failed:', error);
        navigate('/');
      }
    };

    handleCallback();
  }, [exchangeCodeForSessionToken, navigate]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin mb-4">
          <Car className="w-12 h-12 text-purple-500 mx-auto" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Completing Login...</h2>
        <p className="text-gray-300">You'll be redirected to your feed shortly</p>
      </div>
    </div>
  );
}
