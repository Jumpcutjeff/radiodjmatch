import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import { ProtectedRoute, StationRoute, PublicOnlyRoute } from "./components/ProtectedRoutes";

// Pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SelectAccountType from "./pages/SelectAccountType";
import Opportunities from "./pages/Opportunities";
import Djs from "./pages/Djs";
import Stations from "./pages/Stations";
import DjProfile from "./pages/DjProfile";
import StationProfile from "./pages/StationProfile";
import PostOpportunity from "./pages/PostOpportunity";
import Dashboard from "./pages/Dashboard";
import EditProfile from "./pages/EditProfile";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/AdminDashboard";

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/contact" element={<Contact />} />

          {/* Guest Only Routes */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <Register />
              </PublicOnlyRoute>
            }
          />

          {/* Authenticated Setup Routes */}
          <Route
            path="/select-account-type"
            element={
              <ProtectedRoute>
                <SelectAccountType />
              </ProtectedRoute>
            }
          />

          {/* Authenticated General Routes */}
          <Route
            path="/opportunities"
            element={
              <ProtectedRoute>
                <Opportunities />
              </ProtectedRoute>
            }
          />
          <Route
            path="/djs"
            element={
              <ProtectedRoute>
                <Djs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/stations"
            element={
              <ProtectedRoute>
                <Stations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/djs/:uid"
            element={
              <ProtectedRoute>
                <DjProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/stations/:stationId"
            element={
              <ProtectedRoute>
                <StationProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/edit"
            element={
              <ProtectedRoute>
                <EditProfile />
              </ProtectedRoute>
            }
          />

          {/* Station Only Routes */}
          <Route
            path="/post-opportunity"
            element={
              <StationRoute>
                <PostOpportunity />
              </StationRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <StationRoute>
                <Dashboard />
              </StationRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
