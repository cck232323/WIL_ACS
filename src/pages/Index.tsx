import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import FeaturedActivities from "@/components/FeaturedActivities";
import CommunityHome from "@/components/CommunityHome";
import SEO from "@/components/SEO";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    if (!location.hash) return;

    const targetId = location.hash.replace("#", "");
    const scrollToTarget = () => {
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    scrollToTarget();
    const timer = window.setTimeout(scrollToTarget, 100);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "AwareNet",
    "url": "https://awarenet.com",
    "description": "Australia's premier social awareness platform connecting advocates through campaigns, events, and community groups",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://awarenet.com/activities?search={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  return (
    <div className="min-h-screen">
      <SEO 
        title="Connect with Changemakers"
        description="Join AwareNet's vibrant community of advocates. Discover social campaigns, connect with changemakers, and drive the impact you want to see in the world."
        keywords="social awareness, campaigns, community advocacy, social change, small business advertising, social issues Australia"
        structuredData={structuredData}
      />
      <Navigation />
      <div className="pt-16">
        <Hero />
        {user && <CommunityHome />}
        <FeaturedActivities />
      </div>
    </div>
  );
};

export default Index;
