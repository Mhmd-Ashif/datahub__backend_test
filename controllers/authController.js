const authService = require("../services/authService");
const { signToken } = require("../utils/authToken");

async function login(req, res) {
  try {
    const { username, password } = req.body;
    const { user, userType, token } = await authService.login(
      username,
      password,
    );

    // Signed, expiring token used by the protected routes (staff details,
    // announcements, access management). It is issued for BOTH Admin-collection
    // and Staff-collection users. If it cannot be signed the login is refused
    // with a clear message – a login that succeeds without a token would leave
    // the user unable to use any protected screen.
    let authToken;
    try {
      authToken = signToken({
        id: user._id,
        kind: userType === "admin" ? "admin" : "staff",
        passwordHash: user.password,
      });
    } catch (e) {
      console.error("[auth] could not issue authToken:", e.message);
      return res.status(500).json({
        message:
          "Login is temporarily unavailable: the server is missing its security configuration. Please contact the administrator.",
      });
    }

    res.json({ message: "Login successful", user, userType, token, authToken });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

async function forgetPassword(req, res) {
  try {
    const { username, newPassword } = req.body;
    const updatedUser = await authService.forgetPassword(username, newPassword);
    res.json({ message: "Password updated successfully", updatedUser });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

async function navbar(req, res) {
  try {
    const userId = req.params.userId;
    const result = await authService.navbar(userId);
    res.json({ message: "Details fetched for navbar", result });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

module.exports = {
  login,
  forgetPassword,
  navbar,
};
