
import React, { useEffect, useState } from "react";
import "../Assets/css/sign.css";
import frame2 from "../Assets/images/mobile-login.png";
import { BsFillEyeFill, BsFillEyeSlashFill } from "react-icons/bs";
import Profile from "../Assets/images/profile.png";
import { Link, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { makeApiRequest } from "../AxiosServices/apiCall";

function Login() {
  const year = new Date().getFullYear();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState({});
  const [verification, setVerification] = useState(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [sitename, setSitename] = useState("");
  const [siteyear, setSiteyear] = useState("");

  const navigate = useNavigate();

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };



  async function handleLoginSubmit(event) {
    event.preventDefault();

    const validationErrors = {};

    if (!email.trim()) {
      validationErrors.email = "Email is required";
    } else if (!isValidEmail(email.trim())) {
      validationErrors.email = "Invalid email format";
    }

    if (!password) {
      validationErrors.password = "Password is required";
    }

    setLoginError(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    setBusy(true);
    try {
      const response = await makeApiRequest({
        url: "admin-login",
        method: "POST",
        data: { email: email.trim().toLowerCase(), password },
      });
      if (!response?.verification) throw new Error("Unable to start verification.");
      setPassword("");
      setVerification(response.verification);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerification(event) {
    event.preventDefault();
    setBusy(true);
    setVerificationError("");
    try {
      const response = await makeApiRequest({
        url: "admin-login/verify",
        method: "POST",
        data: { token: verification.token, code: verifyCode.trim() },
      });
      setVerifyCode("");
      if (response.verification) {
        setVerification(response.verification);
        return;
      }
      if (!response.data?.id) throw new Error("Unable to verify your sign-in.");
      localStorage.removeItem("token");
      localStorage.setItem("email", response.data.email);
      localStorage.setItem("name", response.data.name);
      localStorage.setItem("role", response.data.role);
      if (response.recoveryCodes?.length) setRecoveryCodes(response.recoveryCodes);
      else navigate("/dashboard", { replace: true });
    } catch (error) {
      setVerificationError(error.response?.data?.message || error.message || "Unable to verify your sign-in.");
    } finally {
      setBusy(false);
    }
  }

  function restartSignIn() {
    setVerification(null);
    setVerificationError("");
    setVerifyCode("");
  }

  useEffect(() => {
    const fetchSocialMediaLinks = async () => {
      try {
        const params = {
          url: "siteAddress",
          method: "GET",
        };

        const response = await makeApiRequest(params);

        const siteData = Array.isArray(response?.data)
          ? response.data[0]
          : response?.data;

        if (siteData) {
          setSitename(siteData.siteName || "");
          setSiteyear(siteData.siteYear || "");
        }
      } catch (error) {
        console.error("Error fetching site details:", error);
      }
    };

    fetchSocialMediaLinks();
  }, []);

  return (
    <>
      <ToastContainer />

      <div className="App">
        <div className="container-fluid">
          <div className="custom-sign min-vh-100">
            <div className="row">
              <div className="col-lg-12">
                <div className="row align-items-center">

                  <div className="col-lg-6 animi">
                    <div className="custom-sign-right">
                      <img
                        src={frame2}
                        className="animated-image"
                        alt="Animated Image"
                      />
                    </div>
                  </div>

                  <div className="col-lg-5">
                    <div className="custom-inside-sign">

                      <div className="text-center">
                        <img
                          style={{ width: "50px" }}
                          src={Profile}
                          alt="Profile"
                        />

                        <p className="fw-bold">Login</p>
                      </div>

                      {recoveryCodes ? (
                        <section>
                          <h2 className="h5">Save your recovery codes</h2>
                          <p className="small">Keep these codes somewhere safe. Each code can replace your authenticator code once when signing in.</p>
                          <ul className="font-monospace small ps-0" style={{ listStyle: "none" }}>
                            {recoveryCodes.map((code) => <li key={code}>{code}</li>)}
                          </ul>
                          <button type="button" className="custom-sign-btn w-100"
                            onClick={() => navigate("/dashboard", { replace: true })}>
                            Open dashboard
                          </button>
                        </section>
                      ) : verification ? (
                        <form onSubmit={handleVerification}>
                          <h2 className="h5">{verification.stage === "email" ? "Verify your email" : "Authenticator verification"}</h2>
                          {verification.stage === "email" && <p className="small">Enter the setup code sent to your email.</p>}
                          {verification.setupKey && (
                            <div className="mb-3">
                              <p className="small mb-1">Add a time-based account named Beige Admin in your authenticator, then enter this setup key.</p>
                              <code className="text-break">{verification.setupKey}</code>
                            </div>
                          )}
                          <label className="form-label" htmlFor="admin-verification-code">
                            {verification.stage === "email" ? "Email code" :
                              verification.setupKey ? "Authenticator code" : "Authenticator or recovery code"}
                          </label>
                          <input id="admin-verification-code" className="form-control custom-input mb-3" required
                            autoComplete="one-time-code" inputMode={verification.stage === "email" || verification.setupKey ? "numeric" : "text"}
                            minLength={6} maxLength={24} value={verifyCode}
                            onChange={(event) => setVerifyCode(event.target.value)} />
                          {verificationError && <p className="text-danger small" role="alert">{verificationError}</p>}
                          <button type="submit" className="custom-sign-btn w-100" disabled={busy}>
                            {busy ? "Verifying…" : "Verify"}
                          </button>
                          <button type="button" className="btn btn-link mt-2" disabled={busy} onClick={restartSignIn}>
                            Start over
                          </button>
                        </form>
                      ) : (
                      <form onSubmit={handleLoginSubmit}>

                        {/* Email */}
                        <div className="mb-3">

                          <label
                            htmlFor="exampleInputEmail1"
                            className="form-label fw-bold"
                          >
                            Email
                          </label>

                          <input
                            type="email"
                            className="form-control custom-input"
                            id="exampleInputEmail1"
                            aria-describedby="emailHelp"
                            placeholder="Example@email.com"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);

                              setLoginError((prev) => ({
                                ...prev,
                                email: "",
                              }));
                            }}
                          />

                          <span style={{ color: "red" }}>
                            {loginError.email && (
                              <p>{loginError.email}</p>
                            )}
                          </span>

                        </div>

                        {/* Password */}
                        <div className="mb-3 position-relative">

                          <label
                            htmlFor="exampleInputPassword1"
                            className="form-label fw-bold"
                          >
                            Password
                          </label>

                          <input
                            type={showPassword ? "text" : "password"}
                            className="form-control custom-input"
                            id="exampleInputPassword1"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);

                              setLoginError((prev) => ({
                                ...prev,
                                password: "",
                              }));
                            }}
                          />

                          <span
                            onClick={togglePasswordVisibility}
                            className="position-absolute"
                            style={{
                              right: "10px",
                              top: "39px",
                              cursor: "pointer",
                            }}
                          >
                            {showPassword ? (
                              <BsFillEyeFill />
                            ) : (
                              <BsFillEyeSlashFill />
                            )}
                          </span>

                          <span style={{ color: "red" }}>
                            {loginError.password && (
                              <p>{loginError.password}</p>
                            )}
                          </span>

                        </div>

                        {/* Forgot Password */}
                        <div className="text-end">
                          <Link to="/forgetpassword">
                            <p className="costom-forgot-color">
                              Forgot Password?
                            </p>
                          </Link>
                        </div>

                        {/* Submit */}
                        <div className="text-center w-100">
                          <button
                            type="submit"
                            disabled={busy}
                            className="custom-sign-btn w-100"
                          >
                            {busy ? "Checking…" : "Continue"}
                          </button>
                        </div>

                        {/* Footer */}
                        <div className="text-center">
                          <p>
                            © {sitename} {siteyear || year} ALL RIGHTS RESERVED
                          </p>
                        </div>

                      </form>
                      )}


                      <div>
                        {/* <Darklight /> */}
                      </div>

                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Login;
