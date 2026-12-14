import { clearStoredUser } from "../utils/auth";

function Navbar({ loggedInUser, onLogout, isHomePage = false }) {
  const sectionPrefix = isHomePage ? "" : "/home.html";

  const handleLogoutClick = () => {
    clearStoredUser();
    if (onLogout) {
      onLogout();
    } else {
      window.location.href = "/home.html";
    }
  };

  return (
    <nav className="navbar">
      <a href={`${sectionPrefix}#home`} className="logo">
        TURF<span>TIME</span>
      </a>

      <div className="nav-links">
        <a href={`${sectionPrefix}#home`}>Home</a>
        <a href={`${sectionPrefix}#about`}>About</a>
        <a href={`${sectionPrefix}#facilities`}>Facilities</a>

        {loggedInUser ? (
          <a href="/booking.html">Book Turf</a>
        ) : (
          <a href="/login.html" className="nav-book-button">
            Book Turf
          </a>
        )}
      </div>

      {loggedInUser ? (
        <div className="nav-user">
          <span>Hi, {loggedInUser.name}</span>

          <button
            className="login-button"
            onClick={handleLogoutClick}
          >
            Logout
          </button>
        </div>
      ) : (
        <a href="/login.html" className="login-button">
          Login / Sign Up
        </a>
      )}
    </nav>
  );
}

export default Navbar;
