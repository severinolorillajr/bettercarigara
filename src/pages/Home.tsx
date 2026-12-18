import Hero from '../components/sections/Hero';
import ServicesSection from '../components/home/ServicesSection';
import GovernmentActivitySection from '../components/home/GovernmentActivitySection';
import SearchBox from '../components/SearchBox';
import Previews from '../components/home/Previews';
import SEO from '../components/SEO';

const Home: React.FC = () => {
  return (
    <>
      <SEO
        title="Home"
        description="Community-built transparency portal for Carigara, Leyte. Find local government services, departments, budgets and contacts in one place."
        keywords="government, local government, services, public services, civic services"
      />
      <main className="flex-grow">
        <Hero />
        <div className="container mx-auto max-w-3xl px-4 pt-8">
          <SearchBox />
        </div>
        <Previews />
        <ServicesSection />
        <GovernmentActivitySection />
      </main>
    </>
  );
};

export default Home;
