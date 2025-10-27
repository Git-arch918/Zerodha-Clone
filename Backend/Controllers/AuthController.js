const User = require("../model/UsersModel");
const { createSecretToken } = require("../util/SecretToken");
const bcrypt = require("bcryptjs");

module.exports.Signup = async (req, res, next) => {
  try {
    const { email, password, username, createdAt } = req.body;
    
    console.log('Received signup request:', { email, username }); // Log request data
    
    // Validate required fields
    if (!email || !password || !username) {
      console.log('Missing required fields:', { email: !!email, password: !!password, username: !!username });
      return res.status(400).json({ 
        success: false,
        message: `Missing required fields: ${[
          !email && 'email',
          !password && 'password',
          !username && 'username'
        ].filter(Boolean).join(', ')}` 
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: "User already exists" 
      });
    }

    const user = await User.create({ 
      email: email.trim(),
      password,
      username: username.trim(),
      createdAt: createdAt || new Date()
    });
    
    const token = createSecretToken(user._id);
    
    // Set cookie with more permissive options for testing
    res.cookie("token", token, {
      httpOnly: false,
      secure: false, // Allow non-HTTPS for local testing
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });
    
    res.status(201).json({ 
      message: "User signed up successfully", 
      success: true, 
      user: {
        email: user.email,
        username: user.username,
        createdAt: user.createdAt
      },
      token // Include token in response for Thunder Client
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ 
      success: false,
      message: error.message || "Error during signup"
    });
  }
};

module.exports.Login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: "All fields are required" });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ success: false, message: "Incorrect email or password" });

    const auth = await bcrypt.compare(password, user.password);
    if (!auth)
      return res.status(401).json({ success: false, message: "Incorrect email or password" });

    // ✅ Create token
    const token = createSecretToken(user._id);

    res.status(200).json({
      success: true,
      message: "User logged in successfully",
      token, // ✅ send token to frontend
      user: {
        email: user.email,
        username: user.username,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Error during login" });
  }
};