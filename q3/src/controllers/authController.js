const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    // 1. name, email and password are required, and password must be at least 6 characters -> 400
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'name, email and a password of at least 6 characters are required', data: null });
    }
    // 2. Reject a duplicate email -> 409
    if (await User.exists({ email })) {
      return res.status(409).json({ success: false, message: 'Email already registered', data: null });
    }
    // 3. Hash the password with 10 salt rounds and create the user.
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10), role });
    // 4. Remove the password from a plain copy of the user before sending it.
    const { password: _removed, ...safeUser } = user.toObject();
    res.status(201).json({ success: true, message: 'User registered', data: safeUser });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    // 1. Fetch the user INCLUDING the password (it has select: false).
    const user = await User.findOne({ email }).select('+password');
    // 2. Same 401 message whether the email or the password is wrong.
    if (!email || !password || !user || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password', data: null });
    }
    // 3. Sign a token with id and role that expires in 2 hours.
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '2h' });
    res.status(200).json({ success: true, message: 'Login successful', data: { token, role: user.role } });
  } catch (err) {
    next(err);
  }
};
