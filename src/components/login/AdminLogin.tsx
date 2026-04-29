import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

function AdminLogin() {
  const [role, setRole] = useState("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: string;
  }>({});

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const clearFieldError = (field: string) => {
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const clearFields = () => {
    setEmail("");
    setPassword("");
    setName("");
    setPhone("");
    setConfirmPassword("");
    setError("");
    setValidationErrors({});
  };
  const validateForm = () => {
    const errors: { [key: string]: string } = {};

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      errors.email = "អ៊ីមែលត្រូវតែបំពេញ";
    } else if (!emailRegex.test(email)) {
      errors.email = "អ៊ីមែលមិនត្រឹមត្រូវ";
    }

    // Password validation
    if (!password.trim()) {
      errors.password = "ពាក្យសម្ងាត់ត្រូវតែបំពេញ";
    } else if (password.length < 6) {
      errors.password = "ពាក្យសម្ងាត់ត្រូវតែមានយ៉ាងហោច 6 តួអក្សរ";
    }

    // Registration specific validation
    if (mode === "register") {
      if (!name.trim()) {
        errors.name = "ឈ្មោះត្រូវតែបំពេញ";
      }

      if (phone && !/^0\d{8,9}$/.test(phone.replace(/\s/g, ""))) {
        errors.phone = "លេខទូរស័ព្ទមិនត្រឹមត្រូវ (ឧ. 012345678)";
      }

      if (!confirmPassword.trim()) {
        errors.confirmPassword = "បញ្ជាក់ពាក្យសម្ងាត់ត្រូវតែបំពេញ";
      } else if (password !== confirmPassword) {
        errors.confirmPassword = "ពាក្យសម្ងាត់មិនដូចគ្នា";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setValidationErrors({});

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (mode === "login") {
        const user = await login(email, password);
        // Redirect based on user role
        navigate(user.role === "cashier" ? "/cashier" : "/");
      } else {
        await register({
          name,
          email,
          password,
          phone: phone || undefined,
          role,
        });
        // After successful registration, switch back to login mode
        setMode("login");
        setName("");
        setPhone("");
        setConfirmPassword("");
      }
    } catch (err: unknown) {
      setError(
        (
          err as {
            response?: { data?: { message?: string } };
            message?: string;
          }
        ).response?.data?.message ||
          (err as { message?: string }).message ||
          "Authentication failed",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-contents">
      <div className="bg-pattern"></div>
      <div className="bg-lines"></div>
      <div className="brand-panel">
        <div className="brand-logo">Fashion</div>
        <div className="brand-sub">Store Management</div>
        <div className="brand-tagline">
          ប្រព័ន្ធគ្រប់គ្រងហាង Fashion
          <br />
          ទំនើប និងមានប្រសិទ្ធភាព
        </div>
        <div className="brand-deco">
          <div className="brand-deco-line"></div>
          <div className="brand-deco-diamond"></div>
          <div className="brand-deco-line right"></div>
        </div>
        <div className="role-cards-preview">
          <div className="role-card-preview admin-card">
            <i className="fas fa-shield-alt"></i>
            <span>ADMIN</span>
          </div>
          <div className="role-card-preview cashier-card">
            <i className="fas fa-cash-register"></i>
            <span>CASHIER</span>
          </div>
        </div>
      </div>

      <div className="form-panel">
        <div className="auth-container">
          <div className="tab-switch">
            <button
              className={`tab-btns ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                clearFields();
              }}
            >
              <i className="fas fa-sign-in-alt"></i> ចូលប្រើប្រាស់
            </button>
            <button
              className={`tab-btns ${mode === "register" ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                clearFields();
              }}
            >
              <i className="fas fa-user-plus"></i> ចុះឈ្មោះ
            </button>
          </div>

          <div className="form-section active">
            <h1 className="auth-title">
              {mode === "login" ? "សូមស្វាគមន៍មក" : "បង្កើតគណនី"}
            </h1>
            <p className="auth-desc">
              {mode === "login"
                ? "ចូលប្រើប្រាស់គណនីរបស់អ្នក ដើម្បីបន្តការងារ"
                : "បង្កើតគណនីថ្មី ដើម្បីចាប់ផ្តើមការងារ"}
            </p>

            {mode === "register" && (
              <div className="role-selector">
                <div
                  className={`role-option admin-opt ${role === "admin" ? "selected" : ""}`}
                  onClick={() => setRole("admin")}
                >
                  <div className="role-check">
                    <i className="fas fa-check"></i>
                  </div>
                  <i className="fas fa-shield-alt"></i>
                  <div className="role-label">Admin</div>
                </div>
                <div
                  className={`role-option cashier-opt ${role === "cashier" ? "selected" : ""}`}
                  onClick={() => setRole("cashier")}
                >
                  <div className="role-check">
                    <i className="fas fa-check"></i>
                  </div>
                  <i className="fas fa-cash-register"></i>
                  <div className="role-label">Cashier</div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {mode === "register" && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះ</label>
                    <div className="input-wrapper">
                      <i className="fas fa-user"></i>
                      <input
                        type="text"
                        className={`form-input ${validationErrors.name ? "error" : ""}`}
                        placeholder="ឈ្មោះពេញ"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onFocus={() => clearFieldError("name")}
                        required
                      />
                    </div>
                    {validationErrors.name && (
                      <div className="field-error">{validationErrors.name}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">លេខទូរស័ព្ទ</label>
                    <div className="input-wrapper">
                      <i className="fas fa-phone"></i>
                      <input
                        type="tel"
                        className={`form-input ${validationErrors.phone ? "error" : ""}`}
                        placeholder="0xx xxx xxx"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        onFocus={() => clearFieldError("phone")}
                      />
                    </div>
                    {validationErrors.phone && (
                      <div className="field-error">
                        {validationErrors.phone}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">អ៊ីមែល</label>
                <div className="input-wrapper">
                  <i className="fas fa-envelope"></i>
                  <input
                    type="email"
                    className={`form-input ${validationErrors.email ? "error" : ""}`}
                    placeholder="yourname@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => clearFieldError("email")}
                    required
                  />
                </div>
                {validationErrors.email && (
                  <div className="field-error">{validationErrors.email}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">ពាក្យសម្ងាត់</label>
                <div className="input-wrapper">
                  <i className="fas fa-lock"></i>
                  <input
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
                  >
                    <i className="fas fa-eye"></i>
                  </span>
                </div>
                {validationErrors.password && (
                  <div className="field-error">{validationErrors.password}</div>
                )}
              </div>

              {mode === "register" && (
                <div className="form-group">
                  <label className="form-label">បញ្ជាក់ពាក្យសម្ងាត់</label>
                  <div className="input-wrapper">
                    <i className="fas fa-lock"></i>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      className={`form-input ${validationErrors.confirmPassword ? "error" : ""}`}
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      onFocus={() => clearFieldError("confirmPassword")}
                      required
                    />
                    <span
                      className="toggle-pwd"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                    >
                      <i className="fas fa-eye"></i>
                    </span>
                  </div>
                  {validationErrors.confirmPassword && (
                    <div className="field-error">
                      {validationErrors.confirmPassword}
                    </div>
                  )}
                </div>
              )}

              {error && <div className="error-message">{error}</div>}
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading
                  ? "កំពុងដំណើរការ..."
                  : mode === "login"
                    ? "ចូលប្រើប្រាស់"
                    : "ចុះឈ្មោះ"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AdminLogin;
