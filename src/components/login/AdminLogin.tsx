import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/logo.png";
function AdminLogin() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  // ✅ Redirect in useEffect, not during render
  useEffect(() => {
    if (isAuthenticated && user) {
      const redirectPath = user.role === "cashier" ? "/cashier" : "/";
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const clearFieldError = (field: string) => {
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) errors.email = "អ៊ីមែលត្រូវតែបំពេញ";
    else if (!emailRegex.test(email)) errors.email = "អ៊ីមែលមិនត្រឹមត្រូវ";

    if (!password.trim()) errors.password = "ពាក្យសម្ងាត់ត្រូវតែបំពេញ";
    else if (password.length < 6) errors.password = "ពាក្យសម្ងាត់ត្រូវតែមានយ៉ាងហោច 6 តួអក្សរ";

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setValidationErrors({});
    if (!validateForm()) return;

    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      const redirectPath = loggedInUser.role === "cashier" ? "/cashier" : "/";
      navigate(redirectPath, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePassword = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setShowPassword(!showPassword);
    }
  };

  return (
    <main
      className="main-contents"
      style={{
        background: "gray",
        position: "relative",
      }}
    >
      <div className="bg-pattern"></div>
      <div className="bg-lines"></div>
      <div className="brand-panel" style={{
        position: "absolute",
        top: "-2%",
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: "600px",
        textAlign: "center",
        
      }}>
        <img src={logo} alt="" style={{width:"220px", height:"220px"}} />
        {/* <div className="brand-logo" style={{ fontSize: "2rem", fontWeight: "bold" }}>Fashion</div> */}
        <div className="brand-desc" style={{ color: "#e8c96d",position: "absolute",bottom:"50px", left:"12rem" }}>
          ប្រព័ន្ធគ្រប់គ្រងហាងលក់សម្លៀកបំពាក់
        </div>
      </div>

      <div className="form-panel" style={{ width: "100%", maxWidth: "450px", margin: "0 auto" }}>
        <div className="auth-container">
          <div
            className="form-section active"
            style={{
              width: "30rem",
              backgroundColor: "white",
              padding: "30px",
              borderRadius: "10px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
             position: "absolute",
             top: "55%",
             left: "50%",
             transform: "translate(-50%, -50%)",
            }}
          >
            <h1
              className="auth-title"
              style={{ fontFamily: "Battambang, cursive", color: "black", textAlign: "center" }}
            >
              សូមស្វាគមន៍មក
            </h1>
            <p className="auth-desc" style={{ textAlign: "center" }}>
              ចូលប្រើប្រាស់គណនីរបស់អ្នក ដើម្បីបន្តការងារ
            </p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">អ៊ីមែល</label>
                <div className="input-wrapper">
                  <i className="fas fa-envelope"></i>
                  <input
                    style={{ color: "#FFA500", backgroundColor: "white" }}
                    type="email"
                    className={`form-input ${validationErrors.email ? "error" : ""}`}
                    placeholder="yourname@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => clearFieldError("email")}
                    required
                  />
                </div>
                {validationErrors.email && <div className="field-error">{validationErrors.email}</div>}
              </div>

              <div className="form-group" style={{ color: "#FFA500", backgroundColor: "white" }}>
                <label className="form-label">ពាក្យសម្ងាត់</label>
                <div className="input-wrapper">
                  <i className="fas fa-lock"></i>
                  <input
                    style={{ color: "#FFA500", backgroundColor: "white" }}
                    type={showPassword ? "text" : "password"}
                    className={`form-input ${validationErrors.password ? "error" : ""}`}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => clearFieldError("password")}
                    required
                  />
                  <span
                    className="toggle-pwd"
                    onClick={() => setShowPassword(!showPassword)}
                    onKeyDown={handleTogglePassword}
                    tabIndex={0}
                    role="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <i className="fas fa-eye"></i>
                  </span>
                </div>
                {validationErrors.password && <div className="field-error">{validationErrors.password}</div>}
              </div>

              {error && <div className="error-message">{error}</div>}
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? "កំពុងដំណើរការ..." : "ចូលប្រើប្រាស់"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AdminLogin;