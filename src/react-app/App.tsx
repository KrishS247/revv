import { BrowserRouter as Router, Routes, Route } from "react-router";
import { AuthProvider } from '@getmocha/users-service/react';
import HomePage from "@/react-app/pages/Home";
import AuthCallbackPage from "@/react-app/pages/AuthCallback";
import OnboardingPage from "@/react-app/pages/Onboarding";
import FeedPage from "@/react-app/pages/Feed";
import MarketplacePage from "@/react-app/pages/Marketplace";
import ListingDetailsPage from "@/react-app/pages/ListingDetails";
import EventsPage from "@/react-app/pages/Events";
import GaragePage from "@/react-app/pages/Garage";
import ReputationLeaderboardPage from "@/react-app/pages/ReputationLeaderboard";
import MessagesPage from "@/react-app/pages/Messages";
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/marketplace/listing/:listingId" element={<ListingDetailsPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/garage" element={<GaragePage />} />
          <Route path="/leaderboard" element={<ReputationLeaderboardPage />} />
          <Route path="/messages" element={<MessagesPage />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
