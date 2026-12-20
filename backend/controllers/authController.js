import User, { normalizeUserRole } from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { parseCoordinates } from '../utils/geoUtils.js';

// @desc    Register a new user (Donor, Receiver, or Admin)
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      organization,
      location,
      latitude,
      longitude,
      bio,
    } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const parsedCoords = parseCoordinates(latitude, longitude);
    if (parsedCoords === null) {
      return res.status(400).json({
        success: false,
        message: 'Invalid latitude or longitude coordinates.',
      });
    }

    const safeRole = role === 'Receiver' ? 'Receiver' : 'Donor';

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: safeRole,
      organization: organization || '',
      location: location || '',
      coordinates: parsedCoords,
      bio: bio || '',
    });

    const token = generateToken(user._id, user.role);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Authenticate user and return JWT
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      '+password'
    );

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked or deactivated. Contact support.',
      });
    }

    user.role = normalizeUserRole(user.role);
    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

const FIREBASE_WEB_API_KEY =
  process.env.FIREBASE_WEB_API_KEY || 'AIzaSyBEhQ3B8fSpaCSO05aqpLccnv69YKMU0oE';

// @desc    Authenticate or register user via Firebase Google Sign-In
// @route   POST /api/auth/google
// @access  Public
export const googleAuth = async (req, res, next) => {
  try {
    const { idToken } = req.body;

    const verifyResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    const verifyData = await verifyResponse.json();
    const firebaseUser = verifyData?.users?.[0];

    if (!verifyResponse.ok || !firebaseUser?.email) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google authentication token.',
      });
    }

    const email = firebaseUser.email.toLowerCase().trim();
    const firebaseUid = firebaseUser.localId || '';
    const displayName = (firebaseUser.displayName || '').trim() || email.split('@')[0];
    const photoUrl = firebaseUser.photoUrl || '';

    let user = await User.findOne({
      $or: [{ email }, ...(firebaseUid ? [{ firebaseUid }] : [])],
    });

    if (user) {
      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'Your account has been blocked or deactivated. Contact support.',
        });
      }

      let updated = false;
      if (firebaseUid && !user.firebaseUid) {
        user.firebaseUid = firebaseUid;
        updated = true;
      }
      if (photoUrl && !user.avatarUrl) {
        user.avatarUrl = photoUrl;
        updated = true;
      }
      if (updated) {
        await user.save();
      }
    } else {
      user = await User.create({
        name: displayName,
        email,
        firebaseUid,
        authProvider: 'google',
        avatarUrl: photoUrl,
        role: 'Donor',
      });
    }

    user.role = normalizeUserRole(user.role);
    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: 'Google sign-in successful.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get currently logged-in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return next(error);
  }
};
