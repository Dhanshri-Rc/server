const Joi = require('joi');

// Register validation
const validateRegister = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).required().messages({
      'string.pattern.base': 'Phone must be 10 digits',
    }),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('customer', 'driver').default('customer'),
    // Driver-specific (optional at registration)
    licenseNumber: Joi.when('role', {
      is: 'driver',
      then: Joi.string().required(),
      // otherwise: Joi.string().optional(),
      otherwise: Joi.string().optional().allow(''),
    }),
    vehicleType: Joi.when('role', {
      is: 'driver',
      then: Joi.string().valid('bike', 'mini_truck', 'large_truck').required(),
      otherwise: Joi.string().optional(),
    }),
    // vehicleNumber: Joi.string().optional(),
    // vehicleModel: Joi.string().optional(),
    vehicleNumber: Joi.when('role', {
  is: 'driver',
  then: Joi.string().required(),
  otherwise: Joi.string().optional().allow('')
}),

vehicleModel: Joi.when('role', {
  is: 'driver',
  then: Joi.string().required(),
  otherwise: Joi.string().optional().allow('')
}),
  });

  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: error.details.map(d => d.message),
    });
  }
  next();
};

// Login validation
const validateLogin = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  next();
};

// Order validation
const validateOrder = (req, res, next) => {
  const schema = Joi.object({
    vehicleType: Joi.string().valid('bike', 'mini_truck', 'large_truck').required(),
    pickup: Joi.object({
      address: Joi.string().required(),
      lat: Joi.number().required(),
      lng: Joi.number().required(),
    }).required(),
    dropoff: Joi.object({
      address: Joi.string().required(),
      lat: Joi.number().required(),
      lng: Joi.number().required(),
    }).required(),
    // distance: Joi.number().positive().required(),
    // distance: Joi.number().min(0.1).required(),
    distance: Joi.number().min(0.1).required(),
    packageDetails: Joi.object({
      description: Joi.string().optional(),
      weight: Joi.number().optional(),
      fragile: Joi.boolean().optional(),
    }).optional(),
    paymentMethod: Joi.string().valid('online', 'cash').default('online'),
    notes: Joi.string().optional(),
  });

  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: error.details.map(d => d.message),
    });
  }
  next();
};

module.exports = { validateRegister, validateLogin, validateOrder };
