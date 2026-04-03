import { Button } from "@/components/ui/button";
import { ArrowRight, Globe, Users, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-causes.jpg";

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src={heroImage} 
          alt="Community members advocating for social change at a gathering"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 gradient-hero opacity-80"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10 text-center text-white px-6 max-w-4xl mx-auto">
        <div className="animate-fade-in">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Raise Awareness, Drive Change in Australia
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-white/90 max-w-2xl mx-auto leading-relaxed">
            Join campaigns, connect with advocates, and create lasting impact on the social issues you care about
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
          <Button variant="hero" size="lg" className="text-lg px-8 py-4" asChild>
            <Link to="/groups">Get Started <ArrowRight className="ml-2" /></Link>
          </Button>
          <Button variant="outline" size="lg" className="text-lg px-8 py-4 bg-white/10 border-white/30 text-white hover:bg-white/20" asChild>
            <Link to="/activities">Browse Campaigns</Link>
          </Button>
        </div>
        
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 shadow-card transition-bounce hover:bg-white/15">
            <Globe className="w-8 h-8 mx-auto mb-3 text-cause-coral" />
            <div className="text-3xl font-bold mb-1">10K+</div>
            <div className="text-white/80">Causes Supported</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 shadow-card transition-bounce hover:bg-white/15">
            <Users className="w-8 h-8 mx-auto mb-3 text-cause-blue" />
            <div className="text-3xl font-bold mb-1">5K+</div>
            <div className="text-white/80">Active Advocates</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 shadow-card transition-bounce hover:bg-white/15">
            <Calendar className="w-8 h-8 mx-auto mb-3 text-cause-sage" />
            <div className="text-3xl font-bold mb-1">500+</div>
            <div className="text-white/80">Campaigns</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
