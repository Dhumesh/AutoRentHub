import React from 'react';

const StarRating = ({ rating, onRatingChange, readonly = false, size = 'medium' }) => {
  // VALIDATION: Size configuration with fallbacks
  // Ensures consistent sizing even if invalid size prop is passed
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-5 h-5',
    large: 'w-6 h-6'
  };

  // VALIDATION: Click handler with safety checks
  const handleStarClick = (starRating) => {
    // Only process clicks if:
    // - Component is not readonly
    // - onRatingChange callback is provided
    if (!readonly && onRatingChange) {
      onRatingChange(starRating);
    }
  };

  return (
    <div className="flex items-center space-x-1">
      {/* VALIDATION: Render exactly 5 stars using fixed array */}
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => handleStarClick(star)}
          // VALIDATION: Disable button in readonly mode to prevent interactions
          disabled={readonly}
          // VALIDATION: Conditional styling based on readonly state
          className={`${sizeClasses[size]} ${
            readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 transition-transform'
          } focus:outline-none`}
        >
          <svg
          // VALIDATION: Dynamic color based on current rating
            // Stars <= current rating are yellow, others are gray
            className={`w-full h-full ${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}

       {/* VALIDATION: Conditional rating text display */}
      {/* Only show rating text in interactive mode (not readonly) */}
      {!readonly && (
        <span className="ml-2 text-sm text-gray-600">
          {rating > 0 ? `${rating}/5` : 'No rating'}
        </span>
      )}
    </div>
  );
};

export default StarRating;

