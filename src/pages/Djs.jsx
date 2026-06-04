import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import AdSlot from "../components/AdSlot";
import { User, Search, Filter, Music, MapPin, Radio, Building2 } from "lucide-react";

export default function Djs() {
  const [djs, setDjs] = useState([]);
  const [filteredDjs, setFilteredDjs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchMarket, setSearchMarket] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("all");
  const [selectedAvailability, setSelectedAvailability] = useState("all");

  useEffect(() => {
    async function fetchDjs() {
      try {
        const djsRef = collection(db, "djProfiles");
        const djsQuery = query(djsRef, orderBy("name", "asc"));
        const djsSnap = await getDocs(djsQuery);
        
        const djsList = djsSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
        setDjs(djsList);
        setFilteredDjs(djsList);
      } catch (err) {
        console.error("Error fetching DJs: ", err);
      } finally {
        setLoading(false);
      }
    }
    fetchDjs();
  }, []);

  // Filter application trigger
  useEffect(() => {
    let result = [...djs];

    // 1. Format filter
    if (selectedFormat !== "all") {
      result = result.filter(dj => dj.formats?.includes(selectedFormat));
    }

    // 2. Availability filter
    if (selectedAvailability !== "all") {
      result = result.filter(dj => dj.availability === selectedAvailability);
    }

    // 3. Location/Market search filter (client-side substring match, case-insensitive)
    if (searchMarket.trim()) {
      const term = searchMarket.toLowerCase().trim();
      result = result.filter(dj => 
        (dj.location && dj.location.toLowerCase().includes(term)) ||
        dj.markets?.some(market => market.toLowerCase().includes(term))
      );
    }

    setFilteredDjs(result);
  }, [searchMarket, selectedFormat, selectedAvailability, djs]);

  const getAvailabilityBadge = (status) => {
    switch (status) {
      case "available":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">Available</span>;
      case "open":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-250">Open to Offers</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">Not Looking</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-primary-navy font-display">DJ & Talent Directory</h1>
        <p className="text-gray-500 text-sm mt-1">Browse available on-air talents, imaging artists, and voice trackers.</p>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left 3 Columns: Directory Feed & Filters */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Filters Bar */}
          <div className="bg-white border border-gray-150 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-primary-navy font-bold text-sm border-b border-gray-100 pb-2">
              <Filter size={16} className="text-accent-red" />
              <span>Filter Directory</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Search Market */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search location..."
                  value={searchMarket}
                  onChange={(e) => setSearchMarket(e.target.value)}
                  className="pl-9 w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                />
              </div>

              {/* Format Dropdown */}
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

              {/* Availability Dropdown */}
              <div>
                <select
                  value={selectedAvailability}
                  onChange={(e) => setSelectedAvailability(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                  <option value="all">All Availabilities</option>
                  <option value="available">Available</option>
                  <option value="open">Open to Offers</option>
                  <option value="not-looking">Not Looking</option>
                </select>
              </div>
            </div>
          </div>

          {/* Directory Listings Grid */}
          {loading ? (
            <div className="flex items-center justify-center min-h-[30vh]">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
            </div>
          ) : filteredDjs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {filteredDjs.map((dj) => (
                <div 
                  key={dj.uid} 
                  className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs hover:border-accent-red hover:shadow transition-all duration-200 flex flex-col justify-between"
                >
                  <div className="p-5 space-y-4">
                    {/* Top: Avatar & Name */}
                     <div className="flex items-center gap-3.5">
                      <div className="h-14 w-14 rounded-xl bg-slate-100 border border-gray-200 overflow-hidden flex items-center justify-center text-primary-navy font-extrabold text-xl flex-shrink-0">
                        {dj.photo ? (
                          <img src={dj.photo} alt={dj.name} className="h-full w-full object-cover" />
                        ) : (
                          dj.name[0].toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-primary-navy truncate">{dj.name}</h3>
                        <div className="mt-1">{getAvailabilityBadge(dj.availability)}</div>
                      </div>
                    </div>

                    {/* Bio Snippet */}
                    <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">
                      {dj.bio || "No biography provided yet."}
                    </p>

                    {/* Meta Lists */}
                    <div className="space-y-2.5 pt-2.5 text-xs text-gray-500 border-t border-gray-50">
                      <div className="flex items-center gap-2 truncate">
                        <MapPin size={14} className="text-accent-red flex-shrink-0" />
                        <span className="truncate"><strong>Location:</strong> {dj.location || dj.markets?.[0] || "Any"}</span>
                      </div>
                      <div className="flex items-center gap-2 truncate">
                        <Music size={14} className="text-accent-red flex-shrink-0" />
                        <span className="truncate"><strong>Formats:</strong> {dj.formats?.join(", ") || "None"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="border-t border-gray-100 p-4 bg-gray-50/50 flex justify-end">
                    <Link
                      to={`/djs/${dj.uid}`}
                      className="px-4 py-2 bg-white border border-gray-300 hover:border-accent-red hover:text-accent-red rounded-lg text-sm font-semibold shadow-xs transition-colors"
                    >
                      View Profile
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white border border-gray-150 rounded-2xl shadow-sm text-gray-400">
              <User size={48} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold">No DJs match your current search criteria.</p>
              <button 
                onClick={() => {
                  setSearchMarket("");
                  setSelectedFormat("all");
                  setSelectedAvailability("all");
                }}
                className="mt-3 text-xs text-accent-red hover:underline font-bold"
              >
                Clear All Filters
              </button>
            </div>
          )}

        </div>

        {/* Right 1 Column: Sidebar & Ad Placement */}
        <div className="space-y-8">
          {/* Ad Slot */}
          <AdSlot size="medium-rectangle" />

          {/* Call-To-Action Widget */}
          <div className="bg-primary-navy text-white rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10">
              <Building2 size={72} />
            </div>
            <h3 className="text-lg font-bold font-display mb-2">Are you a station?</h3>
            <p className="text-xs text-gray-300 mb-4 leading-relaxed">
              Post active job openings, voice-tracking contracts, or looking-for-talent notices on our opportunities board. Completely free.
            </p>
            <Link
              to="/post-opportunity"
              className="inline-flex items-center justify-center w-full px-4 py-2 border border-transparent text-sm font-semibold rounded-lg text-primary-navy bg-white hover:bg-gray-100 shadow transition-colors cursor-pointer"
            >
              Post Open Opportunity
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
