import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActivePage = (path) => {
    // Make dashboard link active if any sub-route of userdashboard is active
    if (path === '/userdashboard') {
        return location.pathname.startsWith('/userdashboard');
    }
     // Make admin link active if any sub-route of admindashboard is active
    if (path === '/admindashboard') {
        return location.pathname.startsWith('/admindashboard');
    }
    return location.pathname === path;
  };

  const navLinks = [
    { name: 'Home', path: '/', public: true },
    { name: 'Vehicles', path: '/vehicles', public: true },
    { name: 'My Bookings', path: '/my-bookings', private: true },
    { name: 'Reviews & Complaints', path: '/my-reviews-complaints', private: true },
    // Dashboard link definition (path remains /userdashboard for staff potentially)
    { name: 'Dashboard', path: '/userdashboard', private: true }, 
  ];

  // Separate link for Admin dashboard access
  const adminLinks = [
    { name: 'Admin Panel', path: '/admindashboard', admin: true },
  ];

  return (
    <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200/60 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-blue-600">
                AutoRentHub
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              // Hide private links if not logged in
              if (link.private && !user) return null;
              
              // ✅ MODIFIED: Hide 'Dashboard' if user is 'admin' OR 'customer'
              // Staff will still see this link if needed.
              if (link.name === 'Dashboard' && (user?.userType === 'admin' || user?.userType === 'customer')) {
                  return null;
              }

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActivePage(link.path)
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-blue-700'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            {/* Render Admin Panel link ONLY for admin/staff */}
            {user && (user.userType === 'admin' || user.userType === 'staff') && adminLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActivePage(link.path)
                    ? 'bg-blue-50 text-blue-700' // Use admin path for active state
                    : 'text-gray-700 hover:bg-gray-100 hover:text-blue-700'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* User Menu (Desktop) */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <Link
                  // Link to user dashboard profile for customers/staff
                  to={user.userType === 'admin' ? '/admindashboard' : '/userdashboard/profile'} 
                  className="flex items-center space-x-2 p-1 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                    {/* User Icon */}
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-gray-700 font-medium text-sm">{user.name}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link to="/login" className="...">Login</Link>
                <Link to="/register" className="...">Register</Link>
              </div>
            )}
          </div>

          {/* Mobile menu button (unchanged) */}
          <div className="md:hidden flex items-center">{/* ... */}</div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="md:hidden border-t border-gray-200/70 bg-white/95 backdrop-blur">
          <div className="space-y-1 px-4 py-3">
            {navLinks.map((link) => {
              if (link.private && !user) return null;
              // ✅ SAME LOGIC APPLIED HERE FOR MOBILE VIEW
              if (link.name === 'Dashboard' && (user?.userType === 'admin' || user?.userType === 'customer')) {
                  return null;
              }
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActivePage(link.path) ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100 hover:text-blue-700'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            {user && (user.userType === 'admin' || user.userType === 'staff') && adminLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActivePage(link.path) ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100 hover:text-blue-700'
                }`}
              >
                {link.name}
              </Link>
            ))}

            {/* Mobile User Menu (unchanged structure) */}
            <div className="mt-3 border-t border-gray-200/70 pt-3">
              {user ? ( <div className="...">{/* Profile Link & Logout */}</div> ) : ( <div className="...">{/* Login & Register */}</div> )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;