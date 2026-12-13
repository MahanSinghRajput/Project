## Question 1: Clinic Appointment API (`q1/src/`)

### `q1/src/config/db.js`

```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
};

module.exports = connectDB;

```

### `q1/src/models/Doctor.js`

```javascript
const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Doctor name is required'],
    trim: true,
    minlength: [3, 'Doctor name must be at least 3 characters'],
  },
  specialization: {
    type: String,
    required: [true, 'Specialization is required'],
    enum: {
      values: ['General', 'Cardiology', 'Dermatology', 'Orthopedics', 'Pediatrics'],
      message: 'Invalid specialization',
    },
  },
  consultationFee: {
    type: Number,
    required: [true, 'Consultation fee is required'],
    min: [100, 'Consultation fee must be at least 100'],
  },
});

module.exports = mongoose.model('Doctor', doctorSchema);

```

### `q1/src/models/Appointment.js`

```javascript
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    patientPhone: {
      type: String,
      required: [true, 'Patient phone is required'],
      match: [/^\d{10}$/, 'Patient phone must be exactly 10 digits'],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    slot: {
      type: String,
      required: [true, 'Slot is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Slot must be in HH:MM format'],
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'completed', 'cancelled'],
        message: 'Invalid status',
      },
      default: 'booked',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);

```

### `q1/src/middleware/logger.js`

```javascript
const logger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} - ${duration}ms`);
  });
  next();
};

module.exports = logger;

```

### `q1/src/middleware/validateAppointment.js`

```javascript
const validateAppointment = (req, res, next) => {
  const requiredFields = ['patientName', 'patientPhone', 'doctor', 'date', 'slot'];
  const missing = requiredFields.filter(
    (field) => req.body[field] === undefined || req.body[field] === null || req.body[field] === ''
  );

  if (missing.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Missing required fields: ${missing.join(', ')}`,
      data: { missingFields: missing },
    });
  }

  next();
};

module.exports = validateAppointment;

```

### `q1/src/middleware/validateObjectId.js`

```javascript
const mongoose = require('mongoose');

const validateObjectId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format',
      data: null,
    });
  }
  next();
};

module.exports = validateObjectId;

```

### `q1/src/middleware/errorHandler.js`

```javascript
const errorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors.join(', '),
      data: null,
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      data: null,
    });
  }

  return res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    data: null,
  });
};

module.exports = errorHandler;

```

### `q1/src/services/appointmentService.js`

```javascript
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

exports.createAppointment = async (payload) => {
  const { doctor, date, slot } = payload;

  // (a) Verify doctor exists
  const doctorExists = await Doctor.findById(doctor);
  if (!doctorExists) {
    throw createError(404, 'Doctor not found');
  }

  // (b) Prevent double-booking the same doctor on the same date and slot
  const appointmentDate = new Date(date);
  const startOfDay = new Date(appointmentDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(appointmentDate);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const conflict = await Appointment.findOne({
    doctor,
    date: { $gte: startOfDay, $lte: endOfDay },
    slot,
    status: 'booked',
  });

  if (conflict) {
    throw createError(409, 'Slot already booked for this doctor');
  }

  return await Appointment.create(payload);
};

exports.getAppointments = async (query) => {
  const filter = {};

  if (query.doctor) filter.doctor = query.doctor;
  if (query.status) filter.status = query.status;
  if (query.date) {
    const start = new Date(`${query.date}T00:00:00.000Z`);
    const end = new Date(`${query.date}T23:59:59.999Z`);
    filter.date = { $gte: start, $lte: end };
  }

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, parseInt(query.limit, 10) || 5);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Appointment.find(filter)
      .sort({ date: 1, slot: 1 })
      .skip(skip)
      .limit(limit),
    Appointment.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);
  return { items, page, limit, total, totalPages };
};

exports.getAppointmentById = async (id) => {
  const appointment = await Appointment.findById(id).populate(
    'doctor',
    'name specialization'
  );
  if (!appointment) {
    throw createError(404, 'Appointment not found');
  }
  return appointment;
};

exports.updateAppointmentStatus = async (id, status) => {
  if (!['completed', 'cancelled'].includes(status)) {
    throw createError(400, 'Status must be either completed or cancelled');
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    throw createError(404, 'Appointment not found');
  }

  // (c) Only a booked appointment can transition to completed or cancelled
  if (appointment.status !== 'booked') {
    throw createError(400, 'Only a booked appointment can be updated');
  }

  appointment.status = status;
  return await appointment.save();
};

exports.deleteAppointment = async (id) => {
  const deleted = await Appointment.findByIdAndDelete(id);
  if (!deleted) {
    throw createError(404, 'Appointment not found');
  }
  return deleted;
};

exports.getAppointmentStats = async () => {
  return await Appointment.aggregate([
    {
      $lookup: {
        from: 'doctors',
        localField: 'doctor',
        foreignField: '_id',
        as: 'doctorInfo',
      },
    },
    { $unwind: '$doctorInfo' },
    {
      $group: {
        _id: '$doctor',
        doctorName: { $first: '$doctorInfo.name' },
        booked: {
          $sum: { $cond: [{ $eq: ['$status', 'booked'] }, 1, 0] },
        },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
        },
        cancelled: {
          $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
        },
        totalFeeEarned: {
          $sum: {
            $cond: [
              { $eq: ['$status', 'completed'] },
              '$doctorInfo.consultationFee',
              0,
            ],
          },
        },
      },
    },
    { $sort: { totalFeeEarned: -1 } },
    {
      $project: {
        _id: 0,
        doctorId: '$_id',
        doctorName: 1,
        counts: {
          booked: '$booked',
          completed: '$completed',
          cancelled: '$cancelled',
        },
        totalFeeEarned: 1,
      },
    },
  ]);
};

```

### `q1/src/controllers/doctorController.js`

```javascript
const Doctor = require('../models/Doctor');

exports.createDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Doctor created',
      data: doctor,
    });
  } catch (err) {
    next(err);
  }
};

exports.getDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find();
    res.status(200).json({
      success: true,
      message: 'Doctors retrieved',
      data: doctors,
    });
  } catch (err) {
    next(err);
  }
};

```

### `q1/src/controllers/appointmentController.js`

```javascript
const appointmentService = require('../services/appointmentService');

exports.createAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.createAppointment(req.body);
    res.status(201).json({
      success: true,
      message: 'Appointment booked',
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAppointments = async (req, res, next) => {
  try {
    const result = await appointmentService.getAppointments(req.query);
    res.status(200).json({
      success: true,
      message: 'Appointments retrieved',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAppointmentStats = async (req, res, next) => {
  try {
    const stats = await appointmentService.getAppointmentStats();
    res.status(200).json({
      success: true,
      message: 'Appointment stats retrieved',
      data: stats,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await appointmentService.getAppointmentById(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Appointment retrieved',
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await appointmentService.updateAppointmentStatus(
      req.params.id,
      req.body.status
    );
    res.status(200).json({
      success: true,
      message: 'Appointment status updated',
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.deleteAppointment(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Appointment deleted',
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

```

### `q1/src/routes/doctorRoutes.js`

```javascript
const router = require('express').Router();
const doctorController = require('../controllers/doctorController');

router.post('/', doctorController.createDoctor);
router.get('/', doctorController.getDoctors);

module.exports = router;

```

### `q1/src/routes/appointmentRoutes.js`

```javascript
const router = require('express').Router();
const appointmentController = require('../controllers/appointmentController');
const validateAppointment = require('../middleware/validateAppointment');
const validateObjectId = require('../middleware/validateObjectId');

router.post('/', validateAppointment, appointmentController.createAppointment);
router.get('/', appointmentController.getAppointments);
router.get('/stats', appointmentController.getAppointmentStats);
router.get('/:id', validateObjectId, appointmentController.getAppointmentById);
router.patch('/:id/status', validateObjectId, appointmentController.updateAppointmentStatus);
router.delete('/:id', validateObjectId, appointmentController.deleteAppointment);

module.exports = router;

```

### `q1/src/app.js`

```javascript
const express = require('express');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

const app = express();

app.use(express.json());
app.use(logger);

app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    data: null,
  });
});

app.use(errorHandler);

module.exports = app;

```

### `q1/src/server.js`

```javascript
require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 8000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });

```

---

## Question 2: Parking Slot Booking Service (`q2/src/`)

### `q2/src/app.js`

```javascript
const express = require('express');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();

// Parse JSON request bodies.
app.use(express.json());

// Mount the booking router at /api/bookings.
app.use('/api/bookings', bookingRoutes);

module.exports = app;

```

### `q2/src/routes/bookingRoutes.js`

```javascript
const router = require('express').Router();
const c = require('../controllers/bookingController');

router.post('/', c.createBooking);
router.get('/active', c.getActiveBookings);

// Register GET /summary here, BEFORE the /:id route.
router.get('/summary', c.getSummary);

router.get('/:id', c.getBookingById);
router.patch('/:id/checkout', c.checkout);

module.exports = router;

```

### `q2/src/events/parkingEvents.js`

```javascript
const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');

const parkingEvents = new EventEmitter();

// Append one line per checkout to logs/checkout.log in this format:
// <ISO time> | <vehicleNo> | <hours> h | Rs <fee>
parkingEvents.on('checkout', (booking) => {
  const line = `${booking.exitTime.toISOString()} | ${booking.vehicleNo} | ${booking.hours} h | Rs ${booking.fee}\n`;
  fs.appendFile(path.join(__dirname, '../../logs/checkout.log'), line, (err) => {
    if (err) console.error('Log write failed:', err.message);
  });
});

module.exports = parkingEvents;

```

### `q2/src/services/bookingService.js`

```javascript
const parkingEvents = require('../events/parkingEvents');

const TOTAL_SLOTS = 3;
const RATE = { car: 40, bike: 20 }; // Rs per hour
const bookings = []; // in-memory store
let nextId = 1;

function createBooking({ vehicleNo, type } = {}) {
  // Rule 1: vehicleNo and type are required; type must be 'car' or 'bike' -> 400
  if (!vehicleNo || !RATE[type]) {
    return { status: 400, message: 'vehicleNo and a valid type are required' };
  }

  // Rule 2: the same vehicle cannot have two active bookings -> 409
  const alreadyParked = bookings.some(
    (b) => b.status === 'active' && b.vehicleNo === vehicleNo.toUpperCase()
  );
  if (alreadyParked) {
    return { status: 409, message: 'Vehicle is already parked' };
  }

  // Rule 3: at most TOTAL_SLOTS active bookings at a time -> 409
  const activeCount = bookings.filter((b) => b.status === 'active').length;
  if (activeCount >= TOTAL_SLOTS) {
    return { status: 409, message: 'Parking is full' };
  }

  const booking = {
    id: nextId++,
    vehicleNo: vehicleNo.toUpperCase(),
    type,
    status: 'active',
    entryTime: new Date(),
  };

  bookings.push(booking);
  return { status: 201, data: booking };
}

function getActiveBookings() {
  // Return only bookings whose status is 'active'.
  return {
    status: 200,
    data: bookings.filter((b) => b.status === 'active'),
  };
}

function getBookingById(id) {
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return { status: 404, message: 'Booking not found' };
  return { status: 200, data: booking };
}

function checkout(id, exitTime = new Date()) {
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return { status: 404, message: 'Booking not found' };

  // Only an active booking can be checked out -> 400
  if (booking.status !== 'active') {
    return { status: 400, message: 'Booking already closed' };
  }

  // Fee = hours parked rounded UP to the next whole hour (minimum 1 hour) x hourly rate.
  const ms = exitTime - booking.entryTime;
  const hours = Math.max(1, Math.ceil(ms / (1000 * 60 * 60)));
  booking.fee = hours * RATE[booking.type];
  booking.hours = hours;
  booking.exitTime = exitTime;
  booking.status = 'completed';

  // Emit the 'checkout' event and pass the booking.
  parkingEvents.emit('checkout', booking);

  return { status: 200, data: booking };
}

function getSummary() {
  // Number of bookings that are still active.
  const active = bookings.filter((b) => b.status === 'active').length;
  const completed = bookings.filter((b) => b.status === 'completed');

  // Total fee collected from all completed bookings.
  const revenue = completed.reduce((sum, b) => sum + b.fee, 0);

  // Completed bookings per vehicle type, e.g. { car: 2, bike: 1 }
  const byType = { car: 0, bike: 0 };
  completed.forEach((b) => {
    byType[b.type] += 1;
  });

  return {
    status: 200,
    data: { active, completed: completed.length, revenue, byType },
  };
}

module.exports = {
  createBooking,
  getActiveBookings,
  getBookingById,
  checkout,
  getSummary,
};

```

### `q2/src/controllers/bookingController.js`

```javascript
const service = require('../services/bookingService');

function send(res, result) {
  res.status(result.status).json({
    success: result.status < 400,
    message: result.message || 'OK',
    data: result.data || null,
  });
}

exports.createBooking = (req, res) => send(res, service.createBooking(req.body));
exports.getActiveBookings = (req, res) => send(res, service.getActiveBookings());
exports.getBookingById = (req, res) => send(res, service.getBookingById(Number(req.params.id)));
exports.getSummary = (req, res) => send(res, service.getSummary());
exports.checkout = (req, res) => send(res, service.checkout(Number(req.params.id)));

```

---

## Question 3: Course Enrollment Portal (`q3/src/`)

### `q3/src/controllers/authController.js`

```javascript
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // 1. name, email and password are required -> 400
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'name, email and password are required',
        data: null,
      });
    }

    // 2. Reject a duplicate email -> 409
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered',
        data: null,
      });
    }

    // 3. Hash the password with 10 salt rounds.
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, role });

    // 4. Respond 201 WITHOUT the password field.
    res.status(201).json({
      success: true,
      message: 'User registered',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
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
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        data: null,
      });
    }

    // 3. Sign a token with id and role, valid for 1 hour.
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { token },
    });
  } catch (err) {
    next(err);
  }
};

```

### `q3/src/middleware/auth.js`

```javascript
const jwt = require('jsonwebtoken');

exports.auth = (req, res, next) => {
  // Expected header -> Authorization: Bearer <token>
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Token missing',
      data: null,
    });
  }

  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    // Invalid signature or expired token
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      data: null,
    });
  }
};

exports.requireRole = (...roles) => (req, res, next) => {
  // Allow the request only if req.user.role is one of the allowed roles -> else 403
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied',
      data: null,
    });
  }
  next();
};

```

### `q3/src/routes/courseRoutes.js`

```javascript
const router = require('express').Router();
const Course = require('../models/Course');
const { auth, requireRole } = require('../middleware/auth');

// Only an admin can create a course.
router.post('/', auth, requireRole('admin'), async (req, res, next) => {
  try {
    const course = await Course.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Course created',
      data: course,
    });
  } catch (err) {
    next(err);
  }
});

// Only a student can enroll; the same student must never be added twice.
router.post('/:id/enroll', auth, requireRole('student'), async (req, res, next) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { enrolledStudents: req.user.id } },
      { new: true }
    );
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
        data: null,
      });
    }
    res.status(200).json({
      success: true,
      message: 'Enrolled',
      data: course,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
```[cite: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]

```






Backend Server & API Development – End
Semester Practical Paper (Set A)
Questions 1–3 | 80 marks | 2 hours 15 minutes of offline coding in VS Code + 15 minutes for
upload to Moodle
Examination instructions
Use only the supplied starter files, packages and local MongoDB. Do not run npm
install; node_modules is already inside each question folder.
Attempt all questions. Q1 is a mini-project built from scratch. Q2 and Q3 are guided
scaffolds: complete the blanks ( ____ ) and any code the comments ask for.
Use Node.js with Express and Mongoose. The server must listen on port 8000, and the
MongoDB connection string must be read from .env ( MONGO_URI ).
Every API response must use the format { success, message, data } .
This paper is assessed through code structure, implementation choices and
completion of the requested logic. Execution evidence is not mandatory, but sample
tests are provided where they apply.
Question Type Marks Suggested time
Q1 Project, build from scratch (multiple tasks) 40 70 min
Q2 Complete the code (in-memory service) 20 32 min
Q3 Complete the code (authentication and roles) 20 33 min
Total 80 135 min
Question 1. Clinic Appointment API – Mini Project (40 marks)
CareWell Clinic wants a backend API so that its reception desk can register doctors and
book, update and cancel patient appointments. Build the API from scratch in the q1/
folder. Only .env and package.json are supplied.
Data models
Model Field Rules
Doctor name String, required, trimmed, minimum 3 characters
1 / 13
Model Field Rules
Doctor specialization String, required; one of General , Cardiology ,
Dermatology , Orthopedics , Pediatrics
Doctor consultationFee Number, required, minimum 100
Appointment patientName String, required, trimmed
Appointment patientPhone String, required, exactly 10 digits
Appointment doctor ObjectId, required, ref: 'Doctor'
Appointment date Date, required
Appointment slot String, required, format HH:MM (e.g. 10:30 )
Appointment status String; one of booked , completed , cancelled ;
default booked
Appointment timestamps Enable createdAt and updatedAt
Endpoints
Method Path Success Error cases
POST /api/doctors 201 + created doctor 400 validation
GET /api/doctors 200 + all doctors –
POST /api/appointments 201 + created
appointment
400 validation, 404
doctor not found, 409
slot already booked
GET /api/appointments 200 + list with filter
and pagination
–
GET /api/appointments/stats 200 + aggregation
result
–
GET /api/appointments/:id 200 + appointment
with doctor populated
400 invalid id, 404 not
found
PATCH /api/appointments/:id/status 200 + updated
appointment
400 invalid status, 404
not found
DELETE /api/appointments/:id 200 + deleted
appointment
400 invalid id, 404 not
found
Required folder structure
2 / 13
q1/
 .env
 package.json
 src/
 server.js
 app.js
 config/db.js
 models/Doctor.js
 models/Appointment.js
 routes/doctorRoutes.js
 routes/appointmentRoutes.js
 controllers/doctorController.js
 controllers/appointmentController.js
 services/appointmentService.js
 middleware/logger.js
 middleware/validateAppointment.js
 middleware/validateObjectId.js
 middleware/errorHandler.js
Tasks and marks
Task What to implement Marks
Task 1 – Setup config/db.js connects Mongoose using
MONGO_URI from .env ; app.js creates the
Express app with express.json() and mounts
both routers under /api ; server.js connects to
the database first, then listens on port 8000.
4
Task 2 – Models Doctor and Appointment schemas with every
validation rule in the data model table, including
the enum, min , the 10-digit phone match , the
HH:MM slot match , the ref and timestamps.
8
Task 3 – Layered CRUD Routes → controllers → service for all doctor and
appointment endpoints. The service must hold the
business rules: (a) return 404 if the doctor does
not exist; (b) return 409 if the same doctor already
has a booked appointment on the same date and
slot; (c) only a booked appointment can be moved
to completed or cancelled , otherwise return
400. GET /:id must populate the doctor's name
and specialization.
12
3 / 13
Task What to implement Marks
Task 4 – Middleware logger prints method, URL and response time;
validateAppointment checks the POST body
before it reaches the controller (400 with the list of
missing fields); validateObjectId returns 400 for
an invalid :id ; a 404 handler for unknown routes; a
central errorHandler that turns Mongoose
ValidationError into 400 and anything else into
500. All responses use { success, message, data
} .
8
Task 5 – Filter and pagination GET /api/appointments supports ?doctor=
<id>&status=booked&date=YYYY-MMDD&page=1&limit=5 , sorted by date then slot.
Defaults: page 1, limit 5. Return data as { items,
page, limit, total, totalPages } .
4
Task 6 – Aggregation GET /api/appointments/stats uses one
aggregation pipeline to return, for each doctor, the
doctor's name, the number of appointments per
status and the total fee earned from completed
appointments, sorted by total fee (highest first).
4
Total 40
Note: The route /api/appointments/stats must be registered before
/api/appointments/:id . Do not hardcode the connection string or port in more than one
place.
Question 2. Parking Slot Booking Service – Complete the Code
(20 marks)
A mall parking lot has 3 slots. The parking service stores bookings in memory, charges Rs
40 per hour for a car and Rs 20 per hour for a bike, writes a log line every time a vehicle
checks out, and reports a summary at GET /api/bookings/summary . Complete the
supplied scaffold in q2/ . Example: a car that enters at 10:00 and exits at 12:10 is charged
for 3 hours, so the fee is Rs 120.
Subtasks and marks
4 / 13
Subtask Marks
Complete the Express app setup and mount the
router at /api/bookings .
2
Complete createBooking() : required-field and
type check (400), duplicate active vehicle (409),
parking full (409), correct success status.
6
Complete getActiveBookings() and
checkout() : closed-booking check (400), fee
rounded up to whole hours with a 1-hour minimum,
status update and event emit.
5
Complete the EventEmitter listener that appends a
checkout line to logs/checkout.log using the fs
module.
3
Complete getSummary() (active count, revenue
from completed bookings, completed count per
vehicle type) and wire GET
/api/bookings/summary in the route and
controller.
4
Total 20
Starter code / guided scaffold
// ---------- src/app.js ----------
const express = require('express');
const bookingRoutes = require('./routes/bookingRoutes');
const app = express();
// Parse JSON request bodies.
app.use(________);
// Mount the booking router at /api/bookings.
app.use(________, ________);
module.exports = app;
// ---------- src/routes/bookingRoutes.js ----------
const router = require('express').Router();
const c = require('../controllers/bookingController');
router.post('/', c.createBooking);
router.get('/active', c.getActiveBookings);
5 / 13
// Register GET /summary here, BEFORE the /:id route.
router.get('________', c.________);
router.get('/:id', c.getBookingById);
router.patch('/:id/checkout', c.checkout);
module.exports = router;
// ---------- src/events/parkingEvents.js ----------
const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');
const parkingEvents = new ________();
// Append one line per checkout to logs/checkout.log in this format:
// <ISO time> | <vehicleNo> | <hours> h | Rs <fee>
parkingEvents.on('________', (booking) => {
 const line = ________;
 fs.________(path.join(__dirname, '../../logs/checkout.log'), line, (err) =>
{
 if (err) console.error('Log write failed:', err.message);
 });
});
module.exports = parkingEvents;
// ---------- src/services/bookingService.js ----------
const parkingEvents = require('../events/parkingEvents');
const TOTAL_SLOTS = 3;
const RATE = { car: 40, bike: 20 }; // Rs per hour
const bookings = []; // in-memory store
let nextId = 1;
function createBooking({ vehicleNo, type } = {}) {
 // Rule 1: vehicleNo and type are required; type must be 'car' or 'bike' ->
400
 if (________) {
 return { status: 400, message: 'vehicleNo and a valid type are required'
};
 }
 // Rule 2: the same vehicle cannot have two active bookings -> 409
 const alreadyParked = bookings.________((b) => ________);
 if (alreadyParked) return { status: 409, message: 'Vehicle is already
parked' };
6 / 13
 // Rule 3: at most TOTAL_SLOTS active bookings at a time -> 409
 const activeCount = ________;
 if (________) return { status: 409, message: 'Parking is full' };
 const booking = {
 id: nextId++,
 vehicleNo: vehicleNo.toUpperCase(),
 type,
 status: 'active',
 entryTime: new Date(),
 };
 bookings.push(booking);
 return { status: ____, data: booking };
}
function getActiveBookings() {
 // Return only bookings whose status is 'active'.
 return { status: 200, data: ________ };
}
function getBookingById(id) {
 const booking = bookings.find((b) => b.id === id);
 if (!booking) return { status: 404, message: 'Booking not found' };
 return { status: 200, data: booking };
}
function checkout(id, exitTime = new Date()) {
 const booking = bookings.find((b) => b.id === id);
 if (!booking) return { status: 404, message: 'Booking not found' };
 // Only an active booking can be checked out -> 400
 if (________) return { status: 400, message: 'Booking already closed' };
 // Fee = hours parked rounded UP to the next whole hour (minimum 1 hour) x
hourly rate.
 const ms = exitTime - booking.entryTime;
 const hours = ________;
 booking.fee = ________;
 booking.hours = hours;
 booking.exitTime = exitTime;
 booking.status = 'completed';
 // Emit the 'checkout' event and pass the booking.
 ________;
 return { status: 200, data: booking };
}
7 / 13
function getSummary() {
 // Number of bookings that are still active.
 const active = ________;
 const completed = bookings.filter((b) => b.status === 'completed');
 // Total fee collected from all completed bookings.
 const revenue = completed.________((sum, b) => ________, 0);
 // Completed bookings per vehicle type, e.g. { car: 2, bike: 1 }
 const byType = { car: 0, bike: 0 };
 completed.forEach((b) => {
 ________;
 });
 return { status: 200, data: { active, completed: completed.length, revenue,
byType } };
}
module.exports = { createBooking, getActiveBookings, getBookingById,
checkout, getSummary };
// ---------- src/controllers/bookingController.js ----------
const service = require('../services/bookingService');
function send(res, result) {
 res.status(result.status).json({
 success: result.status < 400,
 message: result.message || 'OK',
 data: result.data || null,
 });
}
exports.createBooking = (req, res) => send(res,
service.createBooking(req.body));
exports.getActiveBookings = (req, res) => send(res,
service.getActiveBookings());
exports.getBookingById = (req, res) => send(res,
service.getBookingById(Number(req.params.id)));
exports.getSummary = (req, res) => send(res, service.________());
exports.checkout = (req, res) => send(res,
service.checkout(Number(req.params.id)));
Note: Complete the blanks and any code required by the comments. Do not change the
response format in send() .
8 / 13
Question 3. Course Enrollment Portal – Authentication and Roles
(20 marks)
A training portal has two roles. An admin creates courses and a student enrolls in them.
The User and Course models, app.js and server.js are supplied in q3/ and must not
be changed. Complete the auth controller, the two middleware functions and the
protected routes. JWT_SECRET is available in .env .
Subtasks and marks
Subtask Marks
Complete register : required fields (400),
duplicate email (409), hash the password with
bcryptjs, return 201 without the password.
5
Complete login : fetch the user with the
password, compare with bcryptjs (401 on any
mismatch), sign a JWT with id and role that
expires in 1 hour.
5
Complete the auth middleware: read the Bearer
token, verify it, attach the payload to req.user ,
return 401 if the token is missing, invalid or expired.
4
Complete the requireRole(...roles)
middleware: return 403 when the user's role is not
allowed.
3
Wire the protected course routes in the correct
middleware order and complete the enroll query so
that a student is never added twice.
3
Total 20
Supplied models (do not modify)
9 / 13
// src/models/User.js
const userSchema = new mongoose.Schema({
 name: { type: String, required: true },
 email: { type: String, required: true, unique: true, lowercase: true },
 password: { type: String, required: true, select: false },
 role: { type: String, enum: ['student', 'admin'], default: 'student' },
});
// src/models/Course.js
const courseSchema = new mongoose.Schema({
 title: { type: String, required: true },
 seats: { type: Number, required: true, min: 1 },
 enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
});
Starter code / guided scaffold
// ---------- src/controllers/authController.js ----------
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
exports.register = async (req, res, next) => {
 try {
 const { name, email, password, role } = req.body;
 // 1. name, email and password are required -> 400
 if (________) {
 return res.status(400).json({ success: false, message: 'name, email and
password are required', data: null });
 }
 // 2. Reject a duplicate email -> 409
 const existing = await User.________({ email });
 if (existing) {
 return res.status(____).json({ success: false, message: 'Email already
registered', data: null });
 }
 // 3. Hash the password with 10 salt rounds.
 const hashed = await bcrypt.________(password, ____);
 const user = await User.create({ name, email, password: hashed, role });
 // 4. Respond 201 WITHOUT the password field.
 res.status(201).json({
 success: true,
 message: 'User registered',
 data: ________,
 });
 } catch (err) {
10 / 13
 next(err);
 }
};
exports.login = async (req, res, next) => {
 try {
 const { email, password } = req.body;
 // 1. Fetch the user INCLUDING the password (it has select: false).
 const user = await User.findOne({ email }).________;
 // 2. Same 401 message whether the email or the password is wrong.
 const ok = user && (await bcrypt.________(password, user.password));
 if (!ok) {
 return res.status(____).json({ success: false, message: 'Invalid email
or password', data: null });
 }
 // 3. Sign a token with id and role, valid for 1 hour.
 const token = jwt.________(
 { id: ________, role: ________ },
 process.env.________,
 { ________ }
 );
 res.status(200).json({ success: true, message: 'Login successful', data:
{ token } });
 } catch (err) {
 next(err);
 }
};
// ---------- src/middleware/auth.js ----------
const jwt = require('jsonwebtoken');
exports.auth = (req, res, next) => {
 // Expected header -> Authorization: Bearer <token>
 const header = req.headers.________;
 if (!header || !header.startsWith('________')) {
 return res.status(401).json({ success: false, message: 'Token missing',
data: null });
 }
 const token = ________;
 try {
 req.user = jwt.________(token, process.env.JWT_SECRET);
 ________;
 } catch (err) {
 // Invalid signature or expired token
 return res.status(____).json({ success: false, message: 'Invalid or
expired token', data: null });
11 / 13
 }
};
exports.requireRole = (...roles) => (req, res, next) => {
 // Allow the request only if req.user.role is one of the allowed roles ->
else 403
 if (________) {
 return res.status(____).json({ success: false, message: 'Access denied',
data: null });
 }
 next();
};
// ---------- src/routes/courseRoutes.js ----------
const router = require('express').Router();
const Course = require('../models/Course');
const { auth, requireRole } = require('../middleware/auth');
// Only an admin can create a course.
router.post('/', ________, ________, async (req, res, next) => {
 try {
 const course = await Course.create(req.body);
 res.status(201).json({ success: true, message: 'Course created', data:
course });
 } catch (err) { next(err); }
});
// Only a student can enroll; the same student must never be added twice.
router.post('/:id/enroll', ________, ________, async (req, res, next) => {
 try {
 const course = await Course.findByIdAndUpdate(
 req.params.id,
 { ________: { enrolledStudents: req.user.id } },
 { new: true }
 );
 if (!course) {
 return res.status(404).json({ success: false, message: 'Course not
found', data: null });
 }
 res.status(200).json({ success: true, message: 'Enrolled', data: course
});
 } catch (err) { next(err); }
});
module.exports = router;
12 / 13
Note: Complete the blanks and any code required by the comments. Do not hardcode the
JWT secret or return the password in any response.
Submission items
Work inside C:\exam\<RollNo>_A\ with the subfolders q1/ , q2/ and q3/ .
Q1: the complete q1/src/ project with every file in the required folder structure.
Q2: the completed app.js , bookingRoutes.js , parkingEvents.js ,
bookingService.js and bookingController.js .
Q3: the completed authController.js , auth.js and courseRoutes.js .
Zip the <RollNo>_A folder without node_modules and upload it to the Moodle
assignment before the deadline.
13 / 13