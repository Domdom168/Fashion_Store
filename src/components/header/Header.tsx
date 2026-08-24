import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import ChangePasswordModal from "../ChangePasswordModal";
import EditProfileModal from "../EditProfileModal";
import LogoutConfirmModal from "../LogoutConfirmModal";

interface HeaderProps {
  title: string;
  subtitle: string;
  enableChangePassword?: boolean;
}
let timeout: ReturnType<typeof setTimeout>;

const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  enableChangePassword = true,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const openDropdown = () => {
    clearTimeout(timeout);
    setIsDropdownOpen(true);
  };

  const closeDropdown = () => {
    timeout = setTimeout(() => {
      setIsDropdownOpen(false);
    }, 200);
  };
  return (
    <>
      <div className="top-bar">
        <div className="page-title">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        <div className="user-info">
          <div
            className={`user-profile ${isDropdownOpen ? "open" : ""}`}
            onMouseEnter={openDropdown}
            onMouseLeave={closeDropdown}
          >
            <div className="user-avatar">
              {user?.email ? (
                <i className="fas fa-user" aria-hidden />
              ) : (
                <i className="fas fa-user" aria-hidden />
              )}
            </div>

            <div className="user-meta">
              <div className="user-name">{user?.name || "Admin"}</div>
              <div className="user-role">{user?.email || "User"}</div>
            </div>
            <button
              type="button"
              className={`chev ${isDropdownOpen ? "open" : ""}`}
              aria-label="Toggle profile menu"
              onClick={() => setIsDropdownOpen((s) => !s)}
            >
              <i className="fas fa-chevron-down" />
            </button>

            <div className={`profile-dropdown ${isDropdownOpen ? "open" : ""}`}>
              <button
                type="button"
                className="profile-item"
                onClick={() => {
                  setIsEditProfileOpen(true);
                  setIsDropdownOpen(false);
                }}
              >
                <i className="fas fa-user-edit" /> Edit profile
              </button>
              {enableChangePassword && (
                <button
                  type="button"
                  className="profile-item"
                  onClick={() => {
                    setIsChangePasswordOpen(true);
                    setIsDropdownOpen(false);
                  }}
                >
                  <i className="fas fa-key" /> Change password
                </button>
              )}
              <button
                type="button"
                className="profile-item logout-item"
                onClick={() => {
                  setIsLogoutOpen(true);
                  setIsDropdownOpen(false);
                }}
              >
                <i className="fas fa-sign-out-alt" /> Log out
              </button>
            </div>
          </div>
        </div>
      </div>

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />
      <LogoutConfirmModal
        isOpen={isLogoutOpen}
        loading={isLoggingOut}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={async () => {
          setIsLoggingOut(true);
          try {
            await logout();
            navigate("/login");
          } finally {
            setIsLoggingOut(false);
          }
        }}
      />
    </>
  );
};

export default Header;
