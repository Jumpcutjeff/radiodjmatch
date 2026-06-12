import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import AdSlot from "../components/AdSlot";
import ContactModal from "../components/ContactModal";
import { Briefcase, Search, Filter, Plus, Calendar, MapPin, Radio as RadioIcon, DollarSign, Mail, User } from "lucide-react";

export default function Opportunities() {
  const { user, userDoc } = useAuth();
  const [opportunities, setOpportunities] = useState([]);
  const [filteredOpps, setFilteredOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [selectedOpp, setSelectedOpp] = useState(null);

  // Filters State
  const [searchMarket, setSearchMarket] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("all");
  const [selectedJobType, setSelectedJobType] = useState("all");
  const [selectedComp, setSelectedComp] = useState("all");

  useEffect(() => {
    async function fetchOpportunities() {
      try {
        const oppsRef = collection(db, "opportunities");
        const oppsQuery = query(oppsRef, orderBy("createdAt", "desc"));
        const oppsSnap = await getDocs(oppsQuery);
        
        const oppsList = oppsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Only show active opportunities
        const activeOpps = oppsList.filter(o => o.status === "active");
        setOpportunities(activeOpps);
        setFilteredOpps(activeOpps);
      } catch (err) {
        console.error("Error fetching opportunities: ", err);
      } finally {
        setLoading(false);
      }
    }

    fetchOpportunities();
  }, []);

  // Filter application trigger
  useEffect(() => {
    let result = [...opportunities];

    // 1. Format Filter
    if (selectedFormat !== "all") {
      result = result.filter(opp => opp.format === selectedFormat);
    }

    // 2. Job Type Filter
    if (selectedJobType !== "all") {
      result = result.filter(opp => opp.jobType === selectedJobType);
    }

    // 3. Compensation Filter
    if (selectedComp !== "all") {
      result = result.filter(opp => opp.compensation === selectedComp);
    }

    // 4. Market search substring filter
    if (searchMarket.trim()) {
      const term = searchMarket.toLowerCase().trim();
      result = result.filter(opp => opp.market?.toLowerCase().includes(term));
    }

    setFilteredOpps(result);
  }, [searchMarket, selectedFormat, selectedJobType, selectedComp, opportunities]);

  const getJobTypeColor = (type) => {
    switch (type) {
      case "full-time":
        return "bg-green-50 text-green-700 border-green-200";
      case "part-time":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "voice-tracking":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "imaging":
        return "bg-pink-50 text-pink-700 border-pink-200";
      case "fill-in":
        return "bg-yellow-50 text-yellow-700 border-yellow-250";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getJobTypeLabel = (type) => {
    return type?.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const handleContactClick = (opp) => {
    setSelectedOpp(opp);
    setContactModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header section with conditionally visible Post Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-primary-navy font-display">Opportunities Board</h1>
          <p className="text-gray-500 text-sm mt-1">Browse active open mic shifts, contract tracking slots, or imaging positions.</p>
        </div>
        {userDoc?.accountType === "station" && (
          <Link
            to="/post-opportunity"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent-red hover:bg-red-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={16} />
            Post Opportunity
          </Link>
        )}
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left 3 Columns: Listings and filters */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Filters card */}
          <div className="bg-white border border-gray-150 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-primary-navy font-bold text-sm border-b border-gray-100 pb-2">
              <Filter size={16} className="text-accent-red" />
              <span>Filter Postings</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {/* Market search input */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Market..."
                  value={searchMarket}
                  onChange={(e) => setSearchMarket(e.target.value)}
                  className="pl-9 w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                />
              </div>

              {/* Format selection */}
              <div>
                <select
                  value={selectedFormat}
                  onChange={(e) => setSelectedFormat(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                  <option value="all">All Formats</option>
                  <option value="CHR">CHR</option>
                  <option value="Country">Country</option>
                  <option value="AC">AC</option>
                  <option value="Rock">Rock</option>
                  <option value="News/Talk">News/Talk</option>
                  <option value="Sports">Sports</option>
                  <option value="Gospel">Gospel</option>
                  <option value="Classic Hits">Classic Hits</option>
                  <option value="Urban">Urban</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Job Type selection */}
              <div>
                <select
                  value={selectedJobType}
                  onChange={(e) => setSelectedJobType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                  <option value="all">All Job Types</option>
                  <option value="full-time">Full-Time</option>
                  <option value="part-time">Part-Time</option>
                  <option value="voice-tracking">Voice Tracking</option>
                  <option value="imaging">Imaging</option>
                  <option value="fill-in">Fill-In</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Compensation selection */}
              <div>
                <select
                  value={selectedComp}
                  onChange={(e) => setSelectedComp(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                  <option value="all">All Compensations</option>
                  <option value="paid">Paid</option>
                  <option value="negotiable">Negotiable</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="undisclosed">Undisclosed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Opportunities list */}
          {loading ? (
            <div className="flex items-center justify-center min-h-[35vh]">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
            </div>
          ) : filteredOpps.length > 0 ? (
            <div className="space-y-4">
              {filteredOpps.map((opp) => (
                <div
                  key={opp.id}
                  className="bg-white border border-gray-150 p-6 rounded-2xl hover:border-accent-red hover:shadow-xs transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    {/* Header */}
                    <div className="flex justify-between items-start gap-4 mb-2">
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                          {opp.stationName} {opp.callLetters && `(${opp.callLetters})`}
                        </span>
                        <h3 className="text-lg font-bold text-primary-navy mt-0.5">{opp.title}</h3>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getJobTypeColor(opp.jobType)} uppercase tracking-wider`}>
                        {getJobTypeLabel(opp.jobType)}
                      </span>
                    </div>

                    {/* Metadata details */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mb-3.5">
                      <span className="flex items-center gap-1">
                        <MapPin size={12} className="text-accent-red" />
                        {opp.market}
                      </span>
                      <span>&bull;</span>
                      <span className="flex items-center gap-1">
                        <RadioIcon size={12} className="text-accent-red" />
                        Format: {opp.format}
                      </span>
                      <span>&bull;</span>
                      <span className="flex items-center gap-1">
                        <DollarSign size={12} className="text-accent-red" />
                        Comp: <span className="capitalize">{opp.compensation}</span>
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed mb-6 line-clamp-3">
                      {opp.description}
                    </p>
                  </div>

                  {/* Actions footer */}
                  <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <Calendar size={12} />
                      Posted {new Date(opp.createdAt?.toMillis?.() || Date.now()).toLocaleDateString()}
                    </span>
                    <div className="flex gap-3">
                      <Link
                        to={`/stations/${opp.stationId || opp.stationUid}`}
                        className="px-3.5 py-1.5 border border-gray-300 hover:border-gray-400 text-gray-700 rounded-lg text-xs font-semibold transition-colors"
                      >
                        View Station
                      </Link>
                      <button
                        onClick={() => handleContactClick(opp)}
                        className="px-3.5 py-1.5 bg-accent-red hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mail size={12} />
                        Contact Station
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white border border-gray-150 rounded-2xl shadow-sm text-gray-400">
              <Briefcase size={48} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold">No open opportunities found matching your filters.</p>
              <button 
                onClick={() => {
                  setSearchMarket("");
                  setSelectedFormat("all");
                  setSelectedJobType("all");
                  setSelectedComp("all");
                }}
                className="mt-3 text-xs text-accent-red hover:underline font-bold"
              >
                Reset Filters
              </button>
            </div>
          )}

        </div>

        {/* Right 1 Column: Ad slot + CTA */}
        <div className="space-y-6">
          <AdSlot size="medium-rectangle" />

          {/* DJ Profile CTA */}
          <div className="bg-primary-navy text-white rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10">
              <User size={72} />
            </div>
            <h3 className="text-lg font-bold font-display mb-2">Are you a DJ?</h3>
            <p className="text-xs text-gray-300 mb-4 leading-relaxed">
              Create a free profile to display your available formats and metro markets. Link your demo tape directly for stations to review.
            </p>
            <Link
              to="/profile/edit"
              className="inline-flex items-center justify-center w-full px-4 py-2 border border-transparent text-sm font-semibold rounded-lg text-primary-navy bg-white hover:bg-gray-100 shadow transition-colors cursor-pointer"
            >
              Set Up DJ Profile
            </Link>
          </div>
        </div>

      </div>

      {selectedOpp && (
        <ContactModal
          isOpen={contactModalOpen}
          onClose={() => {
            setContactModalOpen(false);
            setSelectedOpp(null);
          }}
          recipientUid={selectedOpp.stationUid}
          recipientStationId={selectedOpp.stationId || null}
          recipientType="station"
          recipientName={selectedOpp.stationName}
          opportunityTitle={selectedOpp.title}
        />
      )}
    </div>
  );
}
