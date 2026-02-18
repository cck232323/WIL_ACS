import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import FeaturedActivities from "@/components/FeaturedActivities";
import SEO from "@/components/SEO";

const Index = () => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Petamant",
    "url": "https://petamant.com",
    "description": "Australia's premier pet social platform connecting pet lovers through activities, events, and community groups",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://petamant.com/activities?search={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  return (
    <div className="min-h-screen">
      <SEO 
        title="Connect with Pet Lovers"
        description="Join Petamant's vibrant community of pet enthusiasts. Discover amazing pet activities, make new friends, and create unforgettable memories with your beloved pets."
        keywords="pet activities, pet community, dog meetups, cat events, pet social platform, pet lovers Australia"
        structuredData={structuredData}
      />
      <Navigation />
      <div className="pt-16">
        <Hero />
        <FeaturedActivities />
      </div>
    </div>
  );
};

export default Index;
