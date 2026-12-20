import React, { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { PageTransition } from "./components/animations";

// ─── Eagerly-loaded pages (above the fold / always needed) ──────────────────
// Home is the most-visited page and should load immediately with no delay.
import Home from "./pages/Home";

// ─── Lazily-loaded pages (code-split into separate JS chunks) ───────────────
// Each lazy() call creates a separate bundle that is only fetched when the
// user navigates to that route, reducing the initial JS payload significantly.
const About             = lazy(() => import("./pages/About"));
const Contact           = lazy(() => import("./pages/Contact"));
const ServiceAreas      = lazy(() => import("./pages/ServiceAreas"));
const Blog              = lazy(() => import("./pages/Blog"));
const BlogPost          = lazy(() => import("./pages/BlogPost"));
const FAQ               = lazy(() => import("./pages/FAQ"));
const ClientPortal      = lazy(() => import("./pages/ClientPortal"));
const RustDownload      = lazy(() => import("./pages/RustDownload"));
const RustApprove       = lazy(() => import("./pages/RustApprove"));
const NotFound          = lazy(() => import("./pages/NotFound"));
const TermsOfService    = lazy(() => import("./pages/TermsOfService"));
const PrivacyPolicy     = lazy(() => import("./pages/PrivacyPolicy"));
const CaseStudies       = lazy(() => import("./pages/CaseStudies"));
const Support           = lazy(() => import("./pages/Support"));
const CaseStudy         = lazy(() => import("./pages/CaseStudy"));
const Testimonials      = lazy(() => import("./pages/Testimonials"));

// Service pages
const VideoSurveillance  = lazy(() => import("./pages/services/VideoSurveillance"));
const AccessControl      = lazy(() => import("./pages/services/AccessControl"));
const FireAlarm          = lazy(() => import("./pages/services/FireAlarm"));
const IntrusionDetection = lazy(() => import("./pages/services/IntrusionDetection"));
const JobsiteSecurity    = lazy(() => import("./pages/services/JobsiteSecurity"));
const VoIP               = lazy(() => import("./pages/services/VoIP"));
const AiVoiceAgent       = lazy(() => import("./pages/services/AiVoiceAgent"));
const CommercialSecurity = lazy(() => import("./pages/services/CommercialSecurity"));
const ApartmentSecurity  = lazy(() => import("./pages/services/ApartmentSecurity"));
const DigitalSignage     = lazy(() => import("./pages/services/DigitalSignage"));
const FiberOptic           = lazy(() => import("./pages/services/FiberOptic"));
const CannabisSecurity     = lazy(() => import("./pages/services/CannabisSecurity"));
const BusinessPhoneSystems = lazy(() => import("./pages/services/BusinessPhoneSystems"));

// Dynamic location / county pages
const LocationPage = lazy(() => import("./pages/LocationPage"));
const CountyPage   = lazy(() => import("./pages/CountyPage"));

// AI Voice Agent landing + town pages
const AiVoiceAgentLanding = lazy(() => import("./pages/AiVoiceAgentLanding"));
const ServiceAreaTown     = lazy(() => import("./pages/ServiceAreaTown"));

// Lead magnet / funnel pages
const SecurityAudit     = lazy(() => import("./pages/SecurityAudit"));

// Live camera viewer
const LiveView          = lazy(() => import("./pages/LiveView"));
const LiveCameras       = lazy(() => import("./pages/LiveCameras"));
const LiveSigns         = lazy(() => import("./pages/LiveSigns"));
const CameraSequence    = lazy(() => import("./pages/CameraSequence"));

// ─── Loading fallback ────────────────────────────────────────────────────────
// Minimal spinner shown while a lazy chunk is being fetched.
// Matches the site's primary brand colour to avoid a jarring flash.
function PageLoader() {
  return (
    <div
      className="flex items-center justify-center min-h-[60vh]"
      aria-label="Loading page"
    >
      <div className="w-10 h-10 rounded-full border-4 border-[#0e319a]/20 border-t-[#0e319a] animate-spin" />
    </div>
  );
}

// ─── Scroll-to-top on route change ──────────────────────────────────────────
function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  return null;
}

// ─── Router ─────────────────────────────────────────────────────────────────
function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/about" component={About} />
        <Route path="/contact" component={Contact} />
        <Route path="/service-areas" component={ServiceAreas} />
        <Route path="/blog" component={Blog} />
        <Route path="/blog/:slug" component={BlogPost} />
        <Route path="/faq" component={FAQ} />
        <Route path="/support" component={Support} />
        <Route path="/client-portal" component={ClientPortal} />
        <Route path="/rust" component={RustDownload} />
        <Route path="/rust/approve" component={RustApprove} />
        <Route path="/services/video-surveillance" component={VideoSurveillance} />
        <Route path="/services/access-control" component={AccessControl} />
        <Route path="/services/fire-alarm-systems" component={FireAlarm} />
        <Route path="/services/intrusion-detection" component={IntrusionDetection} />
        <Route path="/services/jobsite-security" component={JobsiteSecurity} />
        <Route path="/services/voip" component={VoIP} />
        <Route path="/services/ai-voice-agent" component={AiVoiceAgent} />
        {/* Webinar-derived thought-leadership landing page */}
        <Route path="/ai-voice-agent" component={AiVoiceAgentLanding} />
        <Route path="/services/commercial-security" component={CommercialSecurity} />
        <Route path="/services/apartment-security" component={ApartmentSecurity} />
        <Route path="/services/digital-signage" component={DigitalSignage} />
        <Route path="/services/fiber-optic" component={FiberOptic} />
        <Route path="/services/cannabis-security" component={CannabisSecurity} />
        <Route path="/services/business-phone-systems-south-jersey" component={BusinessPhoneSystems} />
        {/* Short URL aliases for landing pages */}
        <Route path="/cameras" component={VideoSurveillance} />
        <Route path="/phone-systems" component={VoIP} />
        {/* Lead magnet funnel pages */}
        <Route path="/free-security-audit" component={SecurityAudit} />
        {/* Dynamic location pages — 60+ towns */}
        <Route path="/locations/:slug" component={LocationPage} />
        {/* Dynamic town service-area pages — 11 local towns */}
        <Route path="/service-areas/:slug" component={ServiceAreaTown} />
        {/* Dynamic county pages — 8 NJ counties */}
        <Route path="/counties/:slug" component={CountyPage} />
        <Route path="/case-studies" component={CaseStudies} />
        <Route path="/case-studies/:slug" component={CaseStudy} />
        <Route path="/testimonials" component={Testimonials} />
        <Route path="/terms-of-service" component={TermsOfService} />
        <Route path="/privacy-policy" component={PrivacyPolicy} />
        {/* Live camera viewer — auto-generated per stream ID */}
        <Route path="/live-cameras" component={LiveCameras} />
        {/* Live customer LED signs, fed by Sign-Link (signs.youneedled.com) */}
        <Route path="/live-signs" component={LiveSigns} />
        <Route path="/live/9600" component={CameraSequence} />
        <Route path="/live/:streamId" component={LiveView} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

// ─── App root ────────────────────────────────────────────────────────────────
function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <ScrollToTop />
          <div className="min-h-screen flex flex-col">
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[9999] focus:bg-[#0e319a] focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-semibold"
            >
              Skip to main content
            </a>
            <Header />
            <main id="main" className="flex-1">
              <PageTransition>
                <Router />
              </PageTransition>
            </main>
            <Footer />
          </div>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
