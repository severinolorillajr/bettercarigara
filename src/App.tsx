import { NuqsAdapter } from 'nuqs/adapters/react';
import { HelmetProvider } from 'react-helmet-async';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import ScrollToTop from './components/ui/ScrollToTop';
import Services from './pages/Services';
import Document from './pages/Document';
import Government from './pages/Government';
import Search from './pages/Search';
import About from './pages/About';
import Budget from './pages/Budget';
import Audits from './pages/Audits';
import Projects from './pages/Projects';
import Procurement from './pages/Procurement';
import Officials from './pages/Officials';
import ZonalValues from './pages/ZonalValues';
import HazardMap from './pages/HazardMap';
import { isMeilisearchEnabled } from './lib/meilisearch';
import { BrowserRouter as Router, Routes, Route } from 'react-router';

function App() {
  return (
    <HelmetProvider>
      <Router>
        <NuqsAdapter>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/services/:category" element={<Services />} />
              <Route path="/services" element={<Services />} />
              <Route
                path="/services/taxes-property/zonal-values"
                element={<ZonalValues />}
              />
              <Route
                path="/services/disaster-preparedness/hazard-map"
                element={<HazardMap />}
              />
              <Route
                path="/services/:category/:documentSlug"
                element={<Document categoryType="service" />}
              />
              <Route path="/government/:category" element={<Government />} />
              <Route path="/government" element={<Government />} />
              <Route path="/about" element={<About />} />
              <Route path="/budget" element={<Budget />} />
              <Route path="/audits" element={<Audits />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/procurement" element={<Procurement />} />
              <Route path="/officials" element={<Officials />} />
              <Route
                path="/government/:category/:documentSlug"
                element={<Document categoryType="government" />}
              />
              {isMeilisearchEnabled && (
                <Route path="/search" element={<Search />} />
              )}
              <Route path="/:lang/:documentSlug" element={<Document />} />
              <Route path="/:documentSlug" element={<Document />} />
            </Routes>
            <Footer />
          </div>
        </NuqsAdapter>
      </Router>
    </HelmetProvider>
  );
}

export default App;
