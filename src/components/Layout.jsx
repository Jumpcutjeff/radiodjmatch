import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogOut, User, Menu, X, Radio } from "lucide-react";

export default function Layout({ children }) {
  const { user, userDoc, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-200/85 backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2.5 text-primary-navy font-display font-extrabold text-2xl tracking-tight">
                <Radio className="h-7 w-7 text-accent-red" />
                <span>RadioDJ <span className="text-accent-red">Match</span></span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-6">
              {user ? (
                <>
                  <Link to="/opportunities" className="text-gray-600 hover:text-accent-red font-medium text-sm transition-colors">
                    Opportunities
                  </Link>
                  <Link to="/djs" className="text-gray-600 hover:text-accent-red font-medium text-sm transition-colors">
                    DJs
                  </Link>
                  <Link to="/stations" className="text-gray-600 hover:text-accent-red font-medium text-sm transition-colors">
                    Stations
                  </Link>
                  {userDoc?.accountType === "station" && (
                    <Link to="/dashboard" className="text-gray-600 hover:text-accent-red font-medium text-sm transition-colors">
                      Dashboard
                    </Link>
                  )}

                  {/* User Profile Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="flex items-center gap-2 text-gray-700 hover:text-primary-navy focus:outline-none cursor-pointer"
                    >
                      <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-primary-navy font-bold text-sm">
                        {userDoc?.displayName?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || <User size={16} />}
                      </div>
                      <span className="text-sm font-semibold max-w-[120px] truncate">{userDoc?.displayName || user.email}</span>
                    </button>

                    {dropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)}></div>
                        <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20 py-1">
                          {isAdmin && (
                            <Link
                              to="/admin"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2 text-sm font-semibold text-red-650 hover:bg-red-50/50 hover:text-red-700 border-b border-gray-100 transition-colors"
                            >
                              Admin Console
                            </Link>
                          )}
                          <Link
                            to="/profile/edit"
                            onClick={() => setDropdownOpen(false)}
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            Edit Profile
                          </Link>
                          <button
                            onClick={() => {
                              setDropdownOpen(false);
                              handleLogout();
                            }}
                            className="w-full text-left block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors flex items-center gap-2 cursor-pointer"
                          >
                            <LogOut size={14} />
                            Log Out
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Link to="/" className="text-gray-600 hover:text-accent-red font-medium text-sm transition-colors">
                    Home
                  </Link>
                  <Link to="/contact" className="text-gray-600 hover:text-accent-red font-medium text-sm transition-colors">
                    Contact
                  </Link>
                  <Link to="/login" className="text-gray-600 hover:text-primary-navy font-medium text-sm transition-colors">
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-accent-red hover:bg-red-700 shadow-sm transition-colors"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </nav>

            {/* Mobile menu button */}
            <div className="flex items-center md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-gray-500 hover:text-primary-navy p-2 cursor-pointer"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-gray-200 bg-white">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {user ? (
                <>
                  <Link
                    to="/opportunities"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                  >
                    Opportunities
                  </Link>
                  <Link
                    to="/djs"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                  >
                    DJs
                  </Link>
                  <Link
                    to="/stations"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                  >
                    Stations
                  </Link>
                  {userDoc?.accountType === "station" && (
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                    >
                      Dashboard
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 rounded-md text-base font-bold text-red-650 hover:bg-red-50/40 hover:text-red-700 border-b border-gray-100/50"
                    >
                      Admin Console
                    </Link>
                  )}
                  <Link
                    to="/profile/edit"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                  >
                    Edit Profile
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut size={16} />
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                  >
                    Home
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-accent-red"
                  >
                    Contact
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-white bg-accent-red hover:bg-red-700 text-center"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-primary-navy text-gray-300 py-8 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-accent-red" />
              <span className="font-display font-bold text-white tracking-wide">RadioDJ Match</span>
            </div>
            <div className="flex space-x-6 text-sm text-gray-400">
              <Link to="/" className="hover:text-white transition-colors">Home</Link>
              <Link to="/opportunities" className="hover:text-white transition-colors">Opportunities</Link>
              <Link to="/djs" className="hover:text-white transition-colors">DJs</Link>
              <Link to="/stations" className="hover:text-white transition-colors">Stations</Link>
              <Link to="/contact" className="hover:text-white transition-colors">Contact</Link>
            </div>
            <div className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} RadioDJ Dude. Built for the Radio Community.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
