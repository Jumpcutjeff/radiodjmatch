import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, query } from "firebase/firestore";
import AdSlot from "../components/AdSlot";
import { Building2, Search, Filter, Radio, MapPin, Briefcase } from "lucide-react";

export default function Stations() {
  const [stations, setStations] = useState([]);
  const [filteredStations, setFilteredStations] = useState([]);
  const [opportunityCounts, setOpportunityCounts] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchMarket, setSearchMarket] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("all");

  useEffect(() => {
    async function fetchStationsAndCounts() {
      try {
        // 1. Fetch all stations
        const stationsRef = collection(db, "stationProfiles");
        const stationsSnap = await getDocs(stationsRef);
        const stationsList = stationsSnap.docs.map(doc => ({ stationId: doc.id, uid: doc.id, ...doc.data() }));

        // 2. Fetch all active opportunities to aggregate open position counts client-side (avoids Firebase joins)
        const oppsRef = collection(db, "opportunities");
        const oppsSnap = await getDocs(oppsRef);
        
        const counts = {};
        oppsSnap.forEach((doc) => {
          const data = doc.data();
          const targetStationId = data.stationId || data.stationUid;
          if (data.status === "active" && targetStationId) {
            counts[targetStationId] = (counts[targetStationId] || 0) + 1;
          }
        });

        setOpportunityCounts(counts);
        setStations(stationsList);
        setFilteredStations(stationsList);
      } catch (err) {
        console.error("Error fetching stations: ", err);
      } finally {
        setLoading(false);
      }
    }

    fetchStationsAndCounts();
  }, []);

  // Filter application trigger
  useEffect(() => {
    let result = [...stations];

    // 1. Format Filter
    if (selectedFormat !== "all") {
      result = result.filter(station => station.format === selectedFormat);
    }

    // 2. Market Search (case-insensitive substring)
    if (searchMarket.trim()) {
      const term = searchMarket.toLowerCase().trim();
      result = result.filter(station => 
        station.market?.toLowerCase().includes(term)
      );
    }

    setFilteredStations(result);
  }, [searchMarket, selectedFormat, stations]);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-primary-navy font-display">Station Directory</h1>
        <p className="text-gray-500 text-sm mt-1">Browse participating radio stations, networks, and production houses.</p>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left 3 Columns: Directory Listings */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Filters Bar */}
          <div className="bg-white border border-gray-150 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-primary-navy font-bold text-sm border-b border-gray-100 pb-2">
              <Filter size={16} className="text-accent-red" />
              <span>Filter Stations</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Market Search */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by metro/market..."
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
            </div>
          </div>

          {/* Listings Cards Grid */}
          {loading ? (
            <div className="flex items-center justify-center min-h-[30vh]">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
            </div>
          ) : filteredStations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {filteredStations.map((station) => {
                const openCount = opportunityCounts[station.stationId] || 0;
                return (
                  <div
                    key={station.stationId}
                    className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs hover:border-accent-red hover:shadow transition-all duration-200 flex flex-col justify-between"
                  >
                    <div className="p-5 space-y-4">
                      {/* Logo and Station details */}
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-14 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden flex items-center justify-center text-primary-navy font-bold text-sm flex-shrink-0">
                          {station.logo ? (
                            <img src={station.logo} alt={station.stationName} className="h-full w-full object-cover" />
                          ) : (
                            <Building2 className="h-7 w-7 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-primary-navy truncate">{station.stationName}</h3>
                          {station.callLetters && (
                            <span className="text-xs font-semibold text-gray-400 uppercase">
                              {station.callLetters}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bio snippet */}
                      <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">
                        {station.about || "No details provided yet."}
                      </p>

                      {/* Metadata tags */}
                      <div className="space-y-2.5 pt-2.5 text-xs text-gray-500 border-t border-gray-50">
                        <div className="flex items-center gap-2 truncate">
                          <MapPin size={14} className="text-accent-red flex-shrink-0" />
                          <span className="truncate"><strong>Market:</strong> {station.market}</span>
                        </div>
                        <div className="flex items-center gap-2 truncate">
                          <Radio size={14} className="text-accent-red flex-shrink-0" />
                          <span className="truncate"><strong>Format:</strong> {station.format}</span>
                        </div>
                        <div className="flex items-center gap-2 text-accent-red font-semibold">
                          <Briefcase size={14} className="flex-shrink-0" />
                          <span>{openCount} active opportunity{openCount !== 1 && "ies"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="border-t border-gray-100 p-4 bg-gray-50/50 flex justify-end">
                      <Link
                        to={`/stations/${station.stationId}`}
                        className="px-4 py-2 bg-white border border-gray-300 hover:border-accent-red hover:text-accent-red rounded-lg text-sm font-semibold shadow-xs transition-colors"
                      >
                        View Station Profile
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-white border border-gray-150 rounded-2xl shadow-sm text-gray-400">
              <Building2 size={48} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold">No stations match your filters.</p>
              <button 
                onClick={() => {
                  setSearchMarket("");
                  setSelectedFormat("all");
                }}
                className="mt-3 text-xs text-accent-red hover:underline font-bold"
              >
                Clear Filters
              </button>
            </div>
          )}

        </div>

        {/* Right 1 Column: Ad Placement */}
        <div className="space-y-6">
          <AdSlot size="medium-rectangle" />
        </div>

      </div>
    </div>
  );
}
