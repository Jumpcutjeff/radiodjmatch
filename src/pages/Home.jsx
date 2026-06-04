import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import AdSlot from "../components/AdSlot";
import { Radio, Users, Briefcase, ChevronRight, Zap, Star } from "lucide-react";

// Mock Fallback Data to ensure the homepage looks premium even if database is empty
const MOCK_OPPORTUNITIES = [
  {
    id: "mock-1",
    stationName: "K-Hits FM",
    callLetters: "KHIT",
    market: "Dallas-Fort Worth",
    format: "CHR",
    jobType: "part-time",
    title: "Weekend/Fill-in Air Talent",
    compensation: "paid",
    createdAt: { toMillis: () => Date.now() - 3600000 * 2 }
  },
  {
    id: "mock-2",
    stationName: "The Eagle",
    callLetters: "KEGL",
    market: "Seattle",
    format: "Rock",
    jobType: "voice-tracking",
    title: "Midday Voice Tracker",
    compensation: "negotiable",
    createdAt: { toMillis: () => Date.now() - 3600000 * 12 }
  },
  {
    id: "mock-3",
    stationName: "Country Roads",
    callLetters: "WCRD",
    market: "Nashville",
    format: "Country",
    jobType: "full-time",
    title: "Morning Show Co-Host",
    compensation: "paid",
    createdAt: { toMillis: () => Date.now() - 3600000 * 24 }
  },
  {
    id: "mock-4",
    stationName: "News Radio 1020",
    callLetters: "KNEW",
    market: "Denver",
    format: "News/Talk",
    jobType: "fill-in",
    title: "Evening News Anchor (Temp)",
    compensation: "undisclosed",
    createdAt: { toMillis: () => Date.now() - 3600000 * 48 }
  }
];

const MOCK_DJS = [
  {
    uid: "mock-dj-1",
    name: "Alex Mercer",
    formats: ["CHR", "AC"],
    location: "Los Angeles",
    markets: ["Los Angeles"],
    availability: "available",
    photo: null
  },
  {
    uid: "mock-dj-2",
    name: "Sarah Jenkins",
    formats: ["Country", "Classic Hits"],
    location: "Nashville",
    markets: ["Nashville"],
    availability: "open",
    photo: null
  },
  {
    uid: "mock-dj-3",
    name: "Marcus Vance (The Voice)",
    formats: ["Urban", "Gospel"],
    location: "Chicago",
    markets: ["Chicago"],
    availability: "available",
    photo: null
  },
  {
    uid: "mock-dj-4",
    name: "Jessica Wilde",
    formats: ["Rock", "Alternative"],
    location: "Seattle",
    markets: ["Seattle"],
    availability: "not-looking",
    photo: null
  }
];

export default function Home() {
  const [opportunities, setOpportunities] = useState([]);
  const [djs, setDjs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch recent active opportunities
        const oppsRef = collection(db, "opportunities");
        const oppsQuery = query(
          oppsRef,
          where("status", "==", "active"),
          orderBy("createdAt", "desc"),
          limit(4)
        );
        const oppsSnap = await getDocs(oppsQuery);
        const oppsList = oppsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setOpportunities(oppsList.length > 0 ? oppsList : MOCK_OPPORTUNITIES);

        // Fetch recent DJ profiles
        const djsRef = collection(db, "djProfiles");
        const djsQuery = query(djsRef, orderBy("createdAt", "desc"), limit(4));
        const djsSnap = await getDocs(djsQuery);
        const djsList = djsSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
        setDjs(djsList.length > 0 ? djsList : MOCK_DJS);
      } catch (err) {
        console.error("Error fetching homepage previews: ", err);
        // Fallback to mock data if there are issues or Firebase rules block unauthenticated reads
        setOpportunities(MOCK_OPPORTUNITIES);
        setDjs(MOCK_DJS);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const getAvailabilityBadge = (status) => {
    switch (status) {
      case "available":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Available</span>;
      case "open":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Open to Offers</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">Not Looking</span>;
    }
  };

  const getJobTypeLabel = (type) => {
    return type?.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border border-gray-100 rounded-3xl p-8 sm:p-12 md:p-16 shadow-sm flex flex-col md:flex-row items-center gap-8">
        <div className="flex-1 space-y-6 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 text-accent-red text-xs font-semibold uppercase tracking-wider">
            <Zap size={14} />
            <span>Connecting radio talent & radio stations</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-primary-navy font-display leading-tight tracking-tight">
            Where Radio Talent <br /> Meets <span className="text-accent-red">Opportunity</span>
          </h1>
          <p className="text-gray-600 text-base sm:text-lg max-w-xl">
            A free community connecting on-air DJs, voice-trackers, and imaging artists with radio stations across the world.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4">
            <Link
              to="/register?type=dj"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-semibold rounded-xl text-white bg-primary-navy hover:bg-slate-800 shadow transition-all cursor-pointer"
            >
              I'm a DJ — Create Profile
            </Link>
            <Link
              to="/register?type=station"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-semibold rounded-xl text-primary-navy bg-white hover:bg-gray-50 shadow-sm transition-all cursor-pointer"
            >
              I'm a Station — Post Jobs
            </Link>
          </div>
        </div>
        <div className="flex-1 flex justify-center items-center">
          {/* Visual Artwork Box using HTML elements to give standard representation */}
          <div className="relative h-64 w-64 md:h-80 md:w-80 rounded-2xl bg-gradient-to-tr from-primary-navy via-slate-800 to-accent-red p-0.5 shadow-xl flex items-center justify-center">
            <div className="bg-white h-full w-full rounded-[14px] p-6 flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <Radio className="h-10 w-10 text-accent-red" />
                <div className="h-2 w-2 rounded-full bg-red-500 animate-ping"></div>
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-1/3 bg-gray-200 rounded"></div>
                <div className="h-4 w-3/4 bg-primary-navy rounded"></div>
                <div className="h-2 w-1/2 bg-gray-200 rounded"></div>
              </div>
              <div className="flex items-center gap-3 border-t border-gray-100 pt-4">
                <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-xs text-primary-navy">DJ</div>
                <div className="flex-1 space-y-1">
                  <div className="h-2.5 w-1/2 bg-gray-200 rounded"></div>
                  <div className="h-2 w-1/3 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scaffolded Leaderboard Ad Slot (Prevents layout shift early) */}
      <AdSlot size="leaderboard" />

      {/* How It Works Section */}
      <section className="bg-white border border-gray-100 rounded-3xl p-8 sm:p-12 shadow-sm text-center">
        <h2 className="text-3xl font-bold font-display text-primary-navy mb-8">How RadioDJ Match Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-accent-red font-bold text-lg">
              1
            </div>
            <h3 className="text-lg font-semibold text-primary-navy">Create Profile</h3>
            <p className="text-gray-500 text-sm">
              DJs list formats, markets, and link their demos. Stations create profiles and listing portfolios.
            </p>
          </div>
          <div className="space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-accent-red font-bold text-lg">
              2
            </div>
            <h3 className="text-lg font-semibold text-primary-navy">Browse Options</h3>
            <p className="text-gray-500 text-sm">
              Search filter-friendly directories to locate qualified talent or active open radio opportunities.
            </p>
          </div>
          <div className="space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-accent-red font-bold text-lg">
              3
            </div>
            <h3 className="text-lg font-semibold text-primary-navy">Connect Safely</h3>
            <p className="text-gray-500 text-sm">
              Send messages through our blind relay. Emails are routed server-side, protecting contact info.
            </p>
          </div>
        </div>
      </section>

      {/* Main Grid: Listings + Featured DJs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left 2 Columns: Recent Opportunities Preview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="text-accent-red" />
              <h2 className="text-2xl font-bold font-display text-primary-navy">Recent Opportunities</h2>
            </div>
            <Link to="/opportunities" className="text-sm font-semibold text-accent-red hover:underline flex items-center">
              View All <ChevronRight size={16} />
            </Link>
          </div>

          <div className="space-y-4">
            {opportunities.map((opp) => (
              <div
                key={opp.id}
                className="bg-white border border-gray-150 p-6 rounded-2xl hover:border-accent-red hover:shadow-sm transition-all duration-200"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {opp.stationName} ({opp.callLetters})
                    </span>
                    <h3 className="text-lg font-bold text-primary-navy hover:text-accent-red transition-colors mt-0.5">
                      <Link to={`/opportunities`}>{opp.title}</Link>
                    </h3>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-accent-red uppercase tracking-wider">
                    {getJobTypeLabel(opp.jobType)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mb-4">
                  <span><strong>Market:</strong> {opp.market}</span>
                  <span>&bull;</span>
                  <span><strong>Format:</strong> {opp.format}</span>
                  <span>&bull;</span>
                  <span><strong>Comp:</strong> <span className="capitalize">{opp.compensation}</span></span>
                </div>
                <div className="flex justify-between items-center text-xs text-gray-400">
                  <span>Posted {new Date(opp.createdAt?.toMillis?.() || Date.now()).toLocaleDateString()}</span>
                  <Link
                    to="/opportunities"
                    className="text-accent-red font-semibold hover:underline"
                  >
                    View & Apply
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Column: Featured DJs Preview & Ad Slot */}
        <div className="space-y-8">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="text-accent-red" />
                <h2 className="text-2xl font-bold font-display text-primary-navy">Featured DJs</h2>
              </div>
              <Link to="/djs" className="text-sm font-semibold text-accent-red hover:underline flex items-center">
                Browse All <ChevronRight size={16} />
              </Link>
            </div>

            <div className="space-y-4">
              {djs.map((dj) => (
                <div
                  key={dj.uid}
                  className="bg-white border border-gray-150 p-4 rounded-xl hover:border-accent-red transition-all duration-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm text-primary-navy shadow-sm">
                      {dj.name[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-primary-navy truncate">{dj.name}</h3>
                        {getAvailabilityBadge(dj.availability)}
                      </div>
                      <div className="text-[11px] text-gray-500 truncate mt-0.5">
                        {dj.formats.join(", ")} &bull; {dj.location || dj.markets?.[0] || ""}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scaffolded Sidebar Ad Slot (Fixed height/width, no CLS) */}
          <AdSlot size="medium-rectangle" />

          {/* CTA Box */}
          <div className="bg-primary-navy text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10">
              <Star size={72} />
            </div>
            <h3 className="text-lg font-bold font-display mb-2">Are you a DJ?</h3>
            <p className="text-xs text-gray-300 mb-4 leading-relaxed">
              Create a free profile to show off your talent, list formats you work, and link to your demo reels. Let stations find you.
            </p>
            <Link
              to="/register?type=dj"
              className="inline-flex items-center justify-center w-full px-4 py-2 border border-transparent text-sm font-semibold rounded-lg text-primary-navy bg-white hover:bg-gray-100 shadow transition-colors cursor-pointer"
            >
              Create Free Profile
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
